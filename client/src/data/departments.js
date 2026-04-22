const departments = {
    "Hospital": [
        {
            id: "dep-h-001",
            name: "Emergency",
            description: "Immediate medical attention for critical conditions and accidents",
            queue: 5,
            wait: "5-10 min",
            counters: 4,
            status: "Available",
            type: "red"
        },
        {
            id: "dep-h-002",
            name: "Outpatient Department",
            description: "General consultations, check-ups, and non-emergency medical services",
            queue: 24,
            wait: "25-30 min",
            counters: 6,
            status: "Busy",
            type: "blue"
        },
        {
            id: "dep-h-003",
            name: "Laboratory",
            description: "Blood tests, urine tests, and diagnostic laboratory services",
            queue: 13,
            wait: "15-20 min",
            counters: 3,
            status: "Available",
            type: "purple"
        }
    ],
    "Bank": [
        {
            id: "dep-b-001",
            name: "Account Services",
            description: "Account opening, deposits, withdrawals, and account management",
            queue: 7,
            wait: "10-15 min",
            counters: 4,
            status: "Available",
            type: "green"
        },
        {
            id: "dep-b-002",
            name: "Loan Services",
            description: "Personal loans, home loans, business loans, and loan inquiries",
            queue: 5,
            wait: "20-25 min",
            counters: 2,
            status: "Available",
            type: "yellow"
        },
        {
            id: "dep-b-003",
            name: "Customer Service",
            description: "General inquiries, complaints, card services, and support",
            queue: 6,
            wait: "8-12 min",
            counters: 3,
            status: "Available",
            type: "blue"
        }
    ],
    "Govt Office": [
        {
            id: "dep-g-001",
            name: "Document Verification",
            description: "Verification of official documents, certificates, and identity proofs",
            queue: 15,
            wait: "20-30 min",
            counters: 4,
            status: "Available",
            type: "blue"
        },
        {
            id: "dep-g-002",
            name: "New Application",
            description: "Submission of new applications for licenses, passports, and IDs",
            queue: 42,
            wait: "45-60 min",
            counters: 8,
            status: "Busy",
            type: "purple"
        },
        {
            id: "dep-g-003",
            name: "Inquiry Counter",
            description: "Information regarding government services and application status",
            queue: 10,
            wait: "10-15 min",
            counters: 2,
            status: "Available",
            type: "green"
        }
    ]
};

export default departments;
