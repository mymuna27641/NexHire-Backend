#!/usr/bin/env bash
# ─────────────────────────────────────────────────────────────
# TalentIQ backend — নতুন (fresh) Ubuntu সার্ভারে এক কমান্ডে setup
#
# ব্যবহার (root হিসেবে):
#   bash setup.sh <domain> [backup.tar.gz]
#
# উদাহরণ:
#   bash setup.sh talentiq-api.duckdns.org
#   bash setup.sh talentiq-api.duckdns.org /root/talentiq-backup-20261205-1800.tar.gz
#
# শুধু নতুন সার্ভারে একবার চালানোর জন্য। আগে DuckDNS-এ নতুন IP বসিয়ে নিন।
# ─────────────────────────────────────────────────────────────
set -euo pipefail

DOMAIN="${1:?প্রথম argument-এ domain দিন, যেমন talentiq-api.duckdns.org}"
BACKUP="${2:-}"

REPO_URL="https://github.com/mymuna27641/NexHire-Backend.git"
APP_USER=talentiq
APP_ROOT=/srv/talentiq
BACKEND=$APP_ROOT/TalentIQ_Hub/backend
DB_NAME=talentiq_db
DB_USER=talentiq_user

step() { echo; echo "══════ $* ══════"; }

[[ $EUID -eq 0 ]] || { echo "root হিসেবে চালান"; exit 1; }
if [[ -n "$BACKUP" && ! -f "$BACKUP" ]]; then
  echo "Backup ফাইল পাওয়া যায়নি: $BACKUP"; exit 1
fi

read -rsp "Gemini API key দিন (লেখা দেখা যাবে না): " GEMINI_API_KEY; echo
[[ -n "$GEMINI_API_KEY" ]] || { echo "Gemini key খালি"; exit 1; }

# ── DNS check: DuckDNS-এ এই সার্ভারের IP বসানো আছে কিনা ──
DNS_IP=$(getent ahostsv4 "$DOMAIN" | awk 'NR==1{print $1}' || true)
if ! hostname -I | tr ' ' '\n' | grep -qx "${DNS_IP:-none}"; then
  echo
  echo "⚠️  $DOMAIN → ${DNS_IP:-কিছু না}, কিন্তু এই সার্ভারের IP: $(hostname -I)"
  echo "   DuckDNS-এ নতুন IP update করেছেন? না করলে SSL (certbot) fail করবে।"
  read -rp "   তবুও চালিয়ে যাবেন? (y/N): " ans
  [[ "$ans" == "y" ]] || exit 1
fi

step "১/৮  প্যাকেজ install"
export DEBIAN_FRONTEND=noninteractive
apt-get update
apt-get upgrade -y
apt-get install -y python3 python3-venv python3-dev build-essential libpq-dev \
                   postgresql postgresql-contrib nginx git ufw openssl \
                   certbot python3-certbot-nginx

step "২/৮  Firewall + swap"
ufw allow OpenSSH
ufw allow 'Nginx Full'
ufw --force enable
MEM_MB=$(free -m | awk '/^Mem:/{print $2}')
if [[ $MEM_MB -lt 3000 ]] && ! swapon --show | grep -q .; then
  fallocate -l 2G /swapfile && chmod 600 /swapfile && mkswap /swapfile && swapon /swapfile
  echo '/swapfile none swap sw 0 0' >> /etc/fstab
  echo "2GB swap যোগ করা হলো (RAM ${MEM_MB}MB)"
fi

step "৩/৮  PostgreSQL database"
DB_PASSWORD=$(openssl rand -hex 24)
(cd /tmp && sudo -u postgres psql -v ON_ERROR_STOP=1 <<SQL
CREATE USER $DB_USER WITH PASSWORD '$DB_PASSWORD';
CREATE DATABASE $DB_NAME OWNER $DB_USER;
SQL
)

step "৪/৮  Code clone + Python packages"
id "$APP_USER" &>/dev/null || useradd --system --create-home --shell /bin/bash "$APP_USER"
mkdir -p "$APP_ROOT" && chown "$APP_USER:$APP_USER" "$APP_ROOT"
echo "(Repo private হলে username + GitHub Personal Access Token চাইবে)"
sudo -u "$APP_USER" git clone "$REPO_URL" "$APP_ROOT/TalentIQ_Hub"
sudo -u "$APP_USER" python3 -m venv "$BACKEND/venv"
sudo -u "$APP_USER" "$BACKEND/venv/bin/pip" install --upgrade pip
sudo -u "$APP_USER" "$BACKEND/venv/bin/pip" install -r "$BACKEND/requirements.txt" gunicorn

step "৫/৮  .env ফাইল"
cat > "$BACKEND/.env" <<EOF
DEBUG=False
SECRET_KEY=$(openssl rand -hex 40)
DB_NAME=$DB_NAME
DB_USER=$DB_USER
DB_PASSWORD=$DB_PASSWORD
DB_HOST=localhost
DB_PORT=5432
GEMINI_API_KEY=$GEMINI_API_KEY
EOF
chown "$APP_USER:$APP_USER" "$BACKEND/.env"
chmod 600 "$BACKEND/.env"

step "৬/৮  Backup restore (যদি দেওয়া থাকে) + migrate + static"
sudo -u "$APP_USER" mkdir -p "$BACKEND/media"
if [[ -n "$BACKUP" ]]; then
  TMP=$(mktemp -d)
  tar -xzf "$BACKUP" -C "$TMP"
  sudo -u postgres pg_restore --no-owner --no-acl --role="$DB_USER" -d "$DB_NAME" < "$TMP/db.dump"
  if [[ -d "$TMP/media" ]]; then
    cp -a "$TMP/media/." "$BACKEND/media/"
    chown -R "$APP_USER:$APP_USER" "$BACKEND/media"
  fi
  rm -rf "$TMP"
  echo "Backup থেকে database + media ফেরত আনা হলো"
fi
cd "$BACKEND"
sudo -u "$APP_USER" venv/bin/python manage.py migrate --noinput
sudo -u "$APP_USER" venv/bin/python manage.py collectstatic --noinput

step "৭/৮  Gunicorn service + Nginx"
WORKERS=$(( 2 * $(nproc) + 1 ))
cat > /etc/systemd/system/talentiq.service <<EOF
[Unit]
Description=TalentIQ Django backend
After=network.target postgresql.service

[Service]
User=$APP_USER
Group=$APP_USER
WorkingDirectory=$BACKEND
ExecStart=$BACKEND/venv/bin/gunicorn config.wsgi:application --workers $WORKERS --timeout 120 --bind 127.0.0.1:8000
Restart=always

[Install]
WantedBy=multi-user.target
EOF
systemctl daemon-reload
systemctl enable --now talentiq

cat > /etc/nginx/sites-available/talentiq <<EOF
server {
    listen 80;
    server_name $DOMAIN;

    client_max_body_size 20M;

    location /static/ { alias $BACKEND/staticfiles/; }
    location /media/  { alias $BACKEND/media/; }

    location / {
        proxy_pass http://127.0.0.1:8000;
        proxy_set_header Host \$host;
        proxy_set_header X-Real-IP \$remote_addr;
        proxy_set_header X-Forwarded-For \$proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto \$scheme;
        proxy_read_timeout 120s;
    }
}
EOF
ln -sf /etc/nginx/sites-available/talentiq /etc/nginx/sites-enabled/talentiq
rm -f /etc/nginx/sites-enabled/default
nginx -t
systemctl reload nginx

step "৮/৮  SSL (Let's Encrypt)"
certbot --nginx -d "$DOMAIN" --non-interactive --agree-tos \
        --register-unsafely-without-email --redirect

if [[ -z "$BACKUP" ]]; then
  echo; echo "Admin (superuser) বানান:"
  sudo -u "$APP_USER" venv/bin/python manage.py createsuperuser
fi

echo
echo "✅ সব শেষ!"
echo "   API docs : https://$DOMAIN/swagger/"
echo "   Admin    : https://$DOMAIN/admin/"
echo "   Log      : journalctl -u talentiq -n 50 --no-pager"
