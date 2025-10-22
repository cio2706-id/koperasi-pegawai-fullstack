flowchart TD
    A[Home Page] --> B[Member Login]
    A --> C[Pengurus Login]
    B --> D[Member Dashboard]
    C --> E[Pengurus Dashboard]
    D --> F[Payment Request Form]
    D --> G[Loan Application Form]
    F --> H[Submit Payment Request]
    G --> I[Submit Loan Request]
    H --> J[API Route payment submit]
    I --> K[API Route loan submit]
    J --> L[Supabase save payment pending]
    K --> M[Supabase save loan pending staff approval]
    L --> N[Staff Review]
    M --> N
    N --> O{Approved by Staff?}
    O -->|Yes| P[Manager Review]
    O -->|No| Q[Rejected]
    P --> R{Approved by Manager?}
    R -->|Yes| S[Treasurer Review]
    R -->|No| Q
    S --> T{Approved by Treasurer?}
    T -->|Yes| U[Chairperson Review]
    T -->|No| Q
    U --> V{Approved by Chair?}
    V -->|Yes| W[Final Approval]
    V -->|No| Q
    W --> X[Call accurate.id API]
    X --> Y[Supabase update status to approved and posted]
    Q --> Z[Notify User]