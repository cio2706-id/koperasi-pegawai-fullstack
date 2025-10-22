-- Create custom types for enums
CREATE TYPE user_role AS ENUM ('MEMBER', 'STAFF', 'MANAGER', 'TREASURER', 'CHAIR');
CREATE TYPE payment_status AS ENUM ('PENDING', 'STAFF_APPROVED', 'MANAGER_APPROVED', 'REJECTED', 'COMPLETED');
CREATE TYPE loan_status AS ENUM ('PENDING', 'STAFF_APPROVED', 'MANAGER_APPROVED', 'TREASURER_APPROVED', 'CHAIR_APPROVED', 'POSTED_TO_ACCURATE', 'REJECTED');
CREATE TYPE loan_type AS ENUM ('REGULAR', 'SPECIAL', 'GOODS', 'TRAVEL');
CREATE TYPE payment_type AS ENUM ('ATK', 'OPERATIONAL', 'OTHER');
CREATE TYPE sync_operation AS ENUM ('FETCH_EMPLOYEES', 'POST_LOAN', 'FETCH_JOURNALS');
CREATE TYPE sync_status AS ENUM ('SUCCESS', 'FAILED', 'PENDING');

-- Profiles table extends auth.users with additional fields
CREATE TABLE profiles (
    id UUID REFERENCES auth.users(id) ON DELETE CASCADE PRIMARY KEY,
    email TEXT NOT NULL,
    full_name TEXT,
    phone TEXT,
    role user_role DEFAULT 'MEMBER' NOT NULL,
    employee_id TEXT, -- from accurate.id
    department TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Payment requests table
CREATE TABLE payment_requests (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    tracking_number TEXT NOT NULL UNIQUE,
    requester_name TEXT NOT NULL,
    requester_email TEXT NOT NULL,
    phone TEXT NOT NULL,
    amount DECIMAL(12,2) NOT NULL,
    description TEXT NOT NULL,
    payment_type payment_type NOT NULL,
    status payment_status DEFAULT 'PENDING' NOT NULL,
    staff_notes TEXT,
    manager_notes TEXT,
    final_amount DECIMAL(12,2),
    file_url TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Loan applications table
CREATE TABLE loan_applications (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    profile_id UUID REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
    loan_type loan_type NOT NULL,
    amount DECIMAL(12,2) NOT NULL,
    purpose TEXT NOT NULL,
    monthly_income DECIMAL(12,2) NOT NULL,
    monthly_deduction DECIMAL(12,2) NOT NULL,
    repayment_period INTEGER NOT NULL, -- in months
    status loan_status DEFAULT 'PENDING' NOT NULL,
    staff_notes TEXT,
    manager_notes TEXT,
    treasurer_notes TEXT,
    chair_notes TEXT,
    accurate_voucher_id TEXT,
    file_urls JSONB, -- array of file URLs
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Savings records table
CREATE TABLE savings_records (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    profile_id UUID REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
    month TEXT NOT NULL, -- YYYY-MM format
    year INTEGER NOT NULL,
    savings_amount DECIMAL(12,2) NOT NULL,
    profit_sharing DECIMAL(12,2) NOT NULL,
    total_savings DECIMAL(12,2) NOT NULL,
    upload_date TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    uploaded_by UUID REFERENCES profiles(id) ON DELETE SET NULL NOT NULL,
    notes TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    UNIQUE(profile_id, month, year)
);

-- Accurate sync logs table
CREATE TABLE accurate_sync_logs (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    operation sync_operation NOT NULL,
    status sync_status NOT NULL,
    request_data JSONB NOT NULL,
    response_data JSONB,
    error_message TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Helper function for updated_at trigger
CREATE OR REPLACE FUNCTION handle_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = timezone('utc'::text, now());
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create triggers for updated_at
CREATE TRIGGER handle_updated_at_profiles BEFORE UPDATE ON profiles
    FOR EACH ROW EXECUTE FUNCTION handle_updated_at();

CREATE TRIGGER handle_updated_at_payment_requests BEFORE UPDATE ON payment_requests
    FOR EACH ROW EXECUTE FUNCTION handle_updated_at();

CREATE TRIGGER handle_updated_at_loan_applications BEFORE UPDATE ON loan_applications
    FOR EACH ROW EXECUTE FUNCTION handle_updated_at();

CREATE TRIGGER handle_updated_at_savings_records BEFORE UPDATE ON savings_records
    FOR EACH ROW EXECUTE FUNCTION handle_updated_at();

-- Function to generate tracking numbers for payment requests
CREATE OR REPLACE FUNCTION generate_tracking_number()
RETURNS TEXT AS $$
DECLARE
    prefix TEXT := 'KOP';
    date_part TEXT := to_char(current_date, 'YYMMDD');
    sequence_num TEXT;
BEGIN
    -- Get the sequence number for today
    SELECT lpad((COUNT(*) + 1)::TEXT, 3, '0') INTO sequence_num
    FROM payment_requests
    WHERE DATE(created_at) = CURRENT_DATE;

    RETURN prefix || date_part || sequence_num;
END;
$$ LANGUAGE plpgsql;

-- Function to automatically create profile when user signs up
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
    INSERT INTO public.profiles (id, email, full_name)
    VALUES (
        NEW.id,
        NEW.email,
        NEW.raw_user_meta_data->>'full_name'
    );
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Trigger to create profile on user signup
CREATE TRIGGER on_auth_user_created
    AFTER INSERT ON auth.users
    FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Create indexes for better performance
CREATE INDEX idx_profiles_email ON profiles(email);
CREATE INDEX idx_profiles_role ON profiles(role);
CREATE INDEX idx_profiles_employee_id ON profiles(employee_id);
CREATE INDEX idx_payment_requests_tracking_number ON payment_requests(tracking_number);
CREATE INDEX idx_payment_requests_status ON payment_requests(status);
CREATE INDEX idx_loan_applications_profile_id ON loan_applications(profile_id);
CREATE INDEX idx_loan_applications_status ON loan_applications(status);
CREATE INDEX idx_savings_records_profile_id ON savings_records(profile_id);
CREATE INDEX idx_savings_records_month_year ON savings_records(month, year);
CREATE INDEX idx_accurate_sync_logs_operation ON accurate_sync_logs(operation);
CREATE INDEX idx_accurate_sync_logs_status ON accurate_sync_logs(status);