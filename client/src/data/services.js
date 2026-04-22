const services = {
    // Hospital Services
    "dep-h-001": [
        {
            id: "srv-h-001",
            name: "Emergency Consultation",
            description: "Immediate medical consultation for emergency cases",
            wait: "5 min",
            queue: 3,
            duration: "15 min",
            fee: "Rs. 1,500",
            type: "red",
            docs: ["Valid ID", "Previous Medical Records (if any)"]
        },
        {
            id: "srv-h-002",
            name: "Trauma Care",
            description: "Treatment for injuries, accidents, and trauma cases",
            wait: "3 min",
            queue: 2,
            duration: "30 min",
            fee: "Rs. 2,000",
            type: "red-light",
            docs: ["Identity Proof", "Emergency Contact details"]
        }
    ],
    "dep-h-002": [
        {
            id: "srv-h-003",
            name: "General Checkup",
            description: "Routine physical examination and health monitoring",
            wait: "25 min",
            queue: 12,
            duration: "20 min",
            fee: "Rs. 500",
            type: "blue",
            docs: ["Valid ID", "Insurance Card (if any)"]
        },
        {
            id: "srv-h-004",
            name: "Specialist Consultation",
            description: "Consultation with senior medical specialists",
            wait: "45 min",
            queue: 8,
            duration: "30 min",
            fee: "Rs. 1,000",
            type: "blue-light",
            docs: ["Referral Letter", "Medical History"]
        }
    ],
    "dep-h-003": [
        {
            id: "srv-h-005",
            name: "Blood Test",
            description: "Comprehensive blood analysis and profiling",
            wait: "15 min",
            queue: 10,
            duration: "10 min",
            fee: "Rs. 800",
            type: "purple",
            docs: ["Prescription", "Fasting (as required)"]
        },
        {
            id: "srv-h-006",
            name: "Radiology (X-Ray/USG)",
            description: "Diagnostic imaging and internal scans",
            wait: "30 min",
            queue: 6,
            duration: "20 min",
            fee: "Rs. 1,200",
            type: "purple-light",
            docs: ["Doctor's Referral", "Previous Scans"]
        }
    ],

    // Bank Services
    "dep-b-001": [
        {
            id: "srv-b-001",
            name: "Account Opening",
            description: "Open a new savings or current bank account",
            wait: "10 min",
            queue: 4,
            duration: "20 min",
            fee: "Free",
            type: "teal",
            docs: ["Citizenship/ID", "Recent Photos", "Utility Bill"]
        },
        {
            id: "srv-b-002",
            name: "Cash Deposit/Withdrawal",
            description: "Fast track deposits and withdrawals above Rs. 100,000",
            wait: "5 min",
            queue: 8,
            duration: "5 min",
            fee: "Free",
            type: "green",
            docs: ["Cheque Book/ID", "Account Details"]
        }
    ],
    "dep-b-002": [
        {
            id: "srv-b-101",
            name: "Personal Loan Inquiry",
            description: "Discussion regarding personal loans and eligibility",
            wait: "15 min",
            queue: 3,
            duration: "20 min",
            fee: "Free",
            type: "yellow",
            docs: ["Salary Slip", "Identity Proof", "Bank Statement"]
        },
        {
            id: "srv-b-102",
            name: "Home/Auto Loan Application",
            description: "Detailed application process for property or vehicle financing",
            wait: "20 min",
            queue: 5,
            duration: "45 min",
            fee: "Application Fee: Rs. 1,000",
            type: "yellow-light",
            docs: ["Property Documents", "Income Proof", "Tax Records"]
        }
    ],
    "dep-b-003": [
        {
            id: "srv-b-003",
            name: "Debit/Credit Card Support",
            description: "Card activation, PIN reset, and complaints",
            wait: "8 min",
            queue: 5,
            duration: "10 min",
            fee: "Free",
            type: "blue",
            docs: ["Valid ID", "Card Last 4 Digits"]
        },
        {
            id: "srv-b-201",
            name: "Mobile/Internet Banking Setup",
            description: "Activation and troubleshooting of digital banking services",
            wait: "10 min",
            queue: 4,
            duration: "15 min",
            fee: "Free",
            type: "blue-light",
            docs: ["Verified Mobile Number", "Account ID"]
        }
    ],

    // Govt Office Services
    "dep-g-001": [
        {
            id: "srv-g-001",
            name: "Citizenship Verification",
            description: "Verification of citizenship documents for official use",
            wait: "20 min",
            queue: 15,
            duration: "15 min",
            fee: "Rs. 100",
            type: "blue",
            docs: ["Original Citizenship", "Verified Photocopies"]
        },
        {
            id: "srv-g-002",
            name: "Birth/Marriage Certificate",
            description: "Issuance or verification of vital records",
            wait: "30 min",
            queue: 8,
            duration: "20 min",
            fee: "Rs. 200",
            type: "blue-light",
            docs: ["Application Form", "Ward Recommendation"]
        }
    ],
    "dep-g-002": [
        {
            id: "srv-g-101",
            name: "Driving License New/Renewal",
            description: "Biometrics and application for driving permits",
            wait: "45 min",
            queue: 35,
            duration: "30 min",
            fee: "Varies (Rs. 500 - 2,500)",
            type: "purple",
            docs: ["Eye Test Report", "Citizenship", "Previous License"]
        },
        {
            id: "srv-g-102",
            name: "Passport (MRP/e-Passport)",
            description: "Application and document submission for national passport",
            wait: "60 min",
            queue: 50,
            duration: "40 min",
            fee: "Rs. 5,000 - 10,000",
            type: "purple-light",
            docs: ["Validated Application", "Citizenship", "Payment Receipt"]
        }
    ],
    "dep-g-003": [
        {
            id: "srv-g-201",
            name: "General Inquiry",
            description: "Information regarding office procedures and requirements",
            wait: "10 min",
            queue: 12,
            duration: "10 min",
            fee: "Free",
            type: "green",
            docs: ["None"]
        },
        {
            id: "srv-g-202",
            name: "Complaint Registration",
            description: "Official registration of grievances and complaints",
            wait: "15 min",
            queue: 4,
            duration: "20 min",
            fee: "Free",
            type: "green-light",
            docs: ["Written Complaint", "Supporting Evidence"]
        }
    ]
};

export default services;
