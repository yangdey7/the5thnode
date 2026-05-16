export const candidateMock = {
  profile: {
    name: "Dorji Sonam",
    role: "Frontend Developer",
    location: "Thimphu, Bhutan",
    completion: 86,
    verification: "Verified",
    resumeStatus: "Parsed 2 hours ago",
  },
  credentials: [
    {
      title: "Bachelor of Computer Science",
      institution: "Royal Thimphu College",
      issued: "15 May 2026",
      expires: "No expiry",
      status: "active" as const,
      qr: "QR verified",
    },
    {
      title: "React Professional Certificate",
      institution: "Bhutan Digital Academy",
      issued: "08 Apr 2026",
      expires: "08 Apr 2028",
      status: "active" as const,
      qr: "QR verified",
    },
    {
      title: "Data Analysis Foundation",
      institution: "GovTech Learning",
      issued: "19 Mar 2026",
      expires: "19 Mar 2027",
      status: "pending" as const,
      qr: "Reviewing",
    },
  ],
  matches: [
    {
      title: "Frontend Developer",
      employer: "Bhutan Tech Solutions",
      match: 94,
      skills: ["React", "TypeScript", "Next.js"],
      indicators: ["Credential fit", "Resume match", "Portfolio signal"],
    },
    {
      title: "UI Engineer",
      employer: "Druk Innovation Lab",
      match: 88,
      skills: ["TailwindCSS", "Design Systems", "Git"],
      indicators: ["Strong UI skills", "Verified degree"],
    },
    {
      title: "Data Product Associate",
      employer: "Himalayan Analytics",
      match: 76,
      skills: ["SQL", "Data Analysis", "Dashboards"],
      indicators: ["Adjacent skills", "Growth role"],
    },
  ],
  requests: [
    {
      employer: "Druk Talent Partners",
      requested: "Resume, verified credentials, contact details",
      time: "12 min ago",
    },
    {
      employer: "Bhutan Tech Solutions",
      requested: "Credential portfolio and skill profile",
      time: "1 hour ago",
    },
  ],
};

export const institutionMock = {
  stats: [
    {
      label: "Credentials issued",
      value: "1,248",
      detail: "Across 18 programs",
      trend: "+12% this month",
      chart: [28, 34, 39, 44, 58, 63],
    },
    {
      label: "Active credentials",
      value: "1,118",
      detail: "Valid and shareable",
      trend: "89.5% active",
      chart: [42, 45, 47, 51, 53, 57],
    },
    {
      label: "Revoked credentials",
      value: "17",
      detail: "Lifecycle controls",
      trend: "3 resolved today",
      chart: [7, 8, 5, 6, 4, 3],
    },
    {
      label: "Pending verification",
      value: "42",
      detail: "Awaiting review",
      trend: "6 urgent",
      chart: [12, 16, 14, 18, 21, 20],
    },
  ],
  candidates: [
    { id: "1234", type: "Degree", status: "Eligible", name: "Dorji Sonam" },
    {
      id: "7821",
      type: "Certificate",
      status: "Needs review",
      name: "Pema Choden",
    },
    { id: "5419", type: "Diploma", status: "Eligible", name: "Karma Wangmo" },
    {
      id: "6642",
      type: "Training",
      status: "Pending data",
      name: "Ugyen Dorji",
    },
  ],
  queue: [
    {
      title: "Bachelor of Computer Science",
      candidate: "Dorji Sonam",
      status: "pending" as const,
      request: "Issuer review",
    },
    {
      title: "Digital Marketing Certificate",
      candidate: "Pema Choden",
      status: "reviewed" as const,
      request: "Final approval",
    },
    {
      title: "Network Fundamentals",
      candidate: "Ugyen Dorji",
      status: "pending" as const,
      request: "Document match",
    },
  ],
};

export const employerMock = {
  candidates: [
    {
      code: "CAND-8F21",
      revealed: false,
      name: "Pema Choden",
      email: "pema.choden@example.bt",
      phone: "+975 17 234 890",
      match: 96,
      skills: ["React", "Next.js", "TypeScript", "UI Design"],
      experience: "2-3 years",
      credentials: 4,
      consent: "Required",
    },
    {
      code: "CAND-42A9",
      revealed: true,
      name: "Dorji Sonam",
      email: "dorji.sonam@example.bt",
      phone: "+975 17 123 456",
      match: 91,
      skills: ["PostgreSQL", "Dashboards", "Data Analysis"],
      experience: "Graduate",
      credentials: 3,
      consent: "Approved",
    },
    {
      code: "CAND-65D2",
      revealed: false,
      name: "Karma Wangmo",
      email: "karma.wangmo@example.bt",
      phone: "+975 17 654 321",
      match: 84,
      skills: ["Docker", "Express.js", "Git"],
      experience: "1-2 years",
      credentials: 2,
      consent: "Required",
    },
  ],
  verifications: [
    {
      candidate: "CAND-8F21",
      credential: "Computer Science Degree",
      status: "valid" as const,
      date: "Today",
      score: "98",
    },
    {
      candidate: "Dorji Sonam",
      credential: "React Professional",
      status: "valid" as const,
      date: "Yesterday",
      score: "95",
    },
    {
      candidate: "CAND-65D2",
      credential: "API Design",
      status: "pending" as const,
      date: "2 days ago",
      score: "82",
    },
  ],
};

export const adminMock = {
  analytics: [
    {
      label: "Total users",
      value: "8,942",
      detail: "Candidate, issuer, employer, admin",
      trend: "+18% quarter",
      chart: [42, 47, 51, 59, 66, 72],
    },
    {
      label: "Active institutions",
      value: "126",
      detail: "Approved issuers",
      trend: "9 pending",
      chart: [15, 18, 20, 24, 29, 31],
    },
    {
      label: "Issued credentials",
      value: "24.8k",
      detail: "Anchored records",
      trend: "+1.2k this week",
      chart: [40, 48, 56, 61, 70, 82],
    },
    {
      label: "Fraud alerts",
      value: "6",
      detail: "Under investigation",
      trend: "2 high severity",
      chart: [3, 5, 2, 6, 4, 7],
    },
    {
      label: "Verification traffic",
      value: "31k",
      detail: "Public QR checks",
      trend: "+23% month",
      chart: [30, 42, 48, 52, 69, 75],
    },
  ],
  institutions: [
    {
      name: "Royal Thimphu College",
      status: "Documents verified",
      submitted: "Today, 10:32",
      owner: "Sonam Choden",
      documents: ["Trade license", "Issuer mandate", "DID registration"],
    },
    {
      name: "Bhutan Digital Academy",
      status: "Pending legal review",
      submitted: "Yesterday, 16:12",
      owner: "Karma Tenzin",
      documents: ["Training license", "Accreditation letter"],
    },
    {
      name: "Himalayan Skills Institute",
      status: "Awaiting registry match",
      submitted: "2 days ago",
      owner: "Pema Wangchuk",
      documents: ["Registry extract", "Signing authority", "Audit contact"],
    },
  ],
  alerts: [
    {
      level: "high",
      title: "Repeated failed hash checks",
      detail: "18 verification attempts from one IP range",
    },
    {
      level: "medium",
      title: "Issuer permission anomaly",
      detail: "Credential issue request outside business hours",
    },
    {
      level: "low",
      title: "NATS delivery spike",
      detail: "Temporary wallet event delivery delay",
    },
  ],
  logs: [
    {
      action: "Credential issued",
      user: "Royal Thimphu College",
      time: "10:42",
      status: "Success",
      ip: "192.168.0.18",
    },
    {
      action: "Consent approved",
      user: "Dorji Sonam",
      time: "09:18",
      status: "Success",
      ip: "192.168.0.22",
    },
    {
      action: "Institution reviewed",
      user: "Platform Admin",
      time: "Yesterday",
      status: "Pending",
      ip: "192.168.0.11",
    },
    {
      action: "Hash verification",
      user: "Public verifier",
      time: "Yesterday",
      status: "Success",
      ip: "203.0.113.4",
    },
  ],
};
