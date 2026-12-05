const demoCvHtml = encodeURIComponent(`
<!doctype html>
<html>
  <head>
    <meta charset="utf-8" />
    <style>
      body { font-family: Arial, sans-serif; color: #111827; padding: 28px; line-height: 1.45; }
      h1 { margin: 0 0 4px; font-size: 26px; }
      h2 { margin-top: 24px; font-size: 15px; text-transform: uppercase; letter-spacing: 0.08em; }
      ul { margin-top: 8px; padding-left: 18px; }
      .muted { color: #4b5563; }
    </style>
  </head>
  <body>
    <h1>Tania Sultana</h1>
    <p class="muted">QA Automation Engineer - Dhaka, Bangladesh</p>
    <h2>Summary</h2>
    <p>QA automation engineer with experience in Selenium, Cypress, API testing, regression planning, and CI quality gates.</p>
    <h2>Experience</h2>
    <ul>
      <li>Built end-to-end regression suites for checkout, login, and reporting workflows.</li>
      <li>Reduced manual smoke testing time by 45% with reusable automation scripts.</li>
      <li>Partnered with developers to triage defects and improve release confidence.</li>
    </ul>
    <h2>Skills</h2>
    <p>Selenium, Cypress, Postman, JavaScript, TestRail, Jira, GitHub Actions</p>
  </body>
</html>
`);

export const demoRecruiterJobs = [
  {
    id: 201,
    title: 'QA Automation Engineer',
    dept: 'Engineering',
    type: 'Full-time',
    location: 'Dhaka / Remote',
    applicants: 4,
    ranked: 4,
    status: 'Open',
    posted: '2d ago',
    icon: 'QA',
    tone: 'blue',
    _raw: {
      id: 201,
      title: 'QA Automation Engineer',
      department: 'Engineering',
      employment_type: 'full_time',
      location: 'Dhaka / Remote',
      status: 'active',
      created_at: '2026-07-26T09:00:00Z',
    },
  },
  {
    id: 202,
    title: 'Frontend React Developer',
    dept: 'Product',
    type: 'Full-time',
    location: 'Remote',
    applicants: 3,
    ranked: 3,
    status: 'Open',
    posted: '4d ago',
    icon: 'FE',
    tone: 'green',
    _raw: {
      id: 202,
      title: 'Frontend React Developer',
      department: 'Product',
      employment_type: 'full_time',
      location: 'Remote',
      status: 'active',
      created_at: '2026-07-24T09:00:00Z',
    },
  },
];

export const demoRecruiterApplicants = [
  {
    id: 301,
    name: 'Tania Sultana',
    email: 'tania.sultana@example.com',
    job: 'QA Automation Engineer',
    jobId: 201,
    applied: '28 Jul',
    status: 'New',
    score: 82,
    combinedScore: 82,
    cv: 86,
    iq: 76,
    finalRank: 1,
    notes: '',
    _raw: {
      id: 301,
      job: { id: 201, title: 'QA Automation Engineer' },
      created_at: '2026-07-28T06:00:00Z',
      cover_letter:
        'I focus on reliable automation coverage, clear defect reporting, and quick feedback for release teams.',
      applicant: {
        id: 501,
        full_name: 'Tania Sultana',
        email: 'tania.sultana@example.com',
        phone: '+880 1712-345678',
        profile: {
          headline: 'QA Automation Engineer',
          location: 'Dhaka, Bangladesh',
          experience: '3 years',
          expected_salary: '65000',
          education: 'BSc in CSE',
          portfolio: 'https://linkedin.com/in/tania-sultana',
          skills: ['Selenium', 'Cypress', 'Postman', 'JavaScript', 'Regression Testing'],
        },
      },
      cv_upload_id: 'demo-cv-tania',
      cv_upload: {
        id: 'demo-cv-tania',
        file_url: `data:text/html;charset=utf-8,${demoCvHtml}`,
      },
      cv_analysis: {
        id: 'demo-analysis-tania',
        cv_score: 86,
        summary:
          'Strong QA automation profile with practical web testing, API validation, and release regression experience. The CV matches the QA Automation Engineer role well.',
        extracted_skills: ['Selenium', 'Cypress', 'Postman', 'JavaScript', 'GitHub Actions'],
        strengths: [
          'Relevant automation tools are clearly represented.',
          'Shows measurable testing impact and regression ownership.',
          'Good balance of API, UI, and release quality experience.',
        ],
        weaknesses: [
          'Could add more detail about test architecture ownership.',
          'Performance and security testing exposure is not highlighted.',
          'Certifications or advanced QA metrics would strengthen the profile.',
        ],
      },
      iq_score: 76,
      combined_score: 82,
      final_rank: 1,
      status: 'applied',
    },
  },
  {
    id: 302,
    name: 'Rafi Ahmed',
    email: 'rafi.ahmed@example.com',
    job: 'QA Automation Engineer',
    jobId: 201,
    applied: '27 Jul',
    status: 'Under Review',
    score: 78,
    combinedScore: 78,
    cv: 80,
    iq: 75,
    finalRank: 2,
    notes: '',
    _raw: {
      id: 302,
      job: { id: 201, title: 'QA Automation Engineer' },
      created_at: '2026-07-27T10:30:00Z',
      applicant: {
        id: 502,
        full_name: 'Rafi Ahmed',
        email: 'rafi.ahmed@example.com',
        profile: {
          headline: 'Manual QA Analyst moving into automation',
          location: 'Chattogram, Bangladesh',
          experience: '2 years',
          skills: ['Manual Testing', 'Selenium', 'Postman', 'Jira'],
        },
      },
      cv_analysis: {
        cv_score: 80,
        summary: 'Solid QA base with growing automation exposure.',
        strengths: ['Good defect reporting discipline.', 'Relevant API testing exposure.'],
        weaknesses: ['Needs more automation framework examples.'],
        extracted_skills: ['Selenium', 'Postman', 'Jira'],
      },
      iq_score: 75,
      combined_score: 78,
      final_rank: 2,
      status: 'reviewing',
    },
  },
  {
    id: 303,
    name: 'Nabila Rahman',
    email: 'nabila.rahman@example.com',
    job: 'Frontend React Developer',
    jobId: 202,
    applied: '26 Jul',
    status: 'Shortlisted',
    score: 88,
    combinedScore: 88,
    cv: 90,
    iq: 85,
    finalRank: 1,
    notes: '',
    _raw: {
      id: 303,
      job: { id: 202, title: 'Frontend React Developer' },
      created_at: '2026-07-26T08:45:00Z',
      applicant: {
        id: 503,
        full_name: 'Nabila Rahman',
        email: 'nabila.rahman@example.com',
        profile: {
          headline: 'React Developer',
          location: 'Sylhet, Bangladesh',
          experience: '4 years',
          skills: ['React', 'TypeScript', 'CSS', 'Testing Library'],
        },
      },
      cv_analysis: {
        cv_score: 90,
        summary: 'Excellent frontend match with strong React and testing experience.',
        strengths: ['Strong React experience.', 'Good testing and UI quality focus.'],
        weaknesses: ['Could include more accessibility examples.'],
        extracted_skills: ['React', 'TypeScript', 'CSS', 'Testing Library'],
      },
      iq_score: 85,
      combined_score: 88,
      final_rank: 1,
      status: 'shortlisted',
    },
  },
];
