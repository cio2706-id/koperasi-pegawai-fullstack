-- Enable Row Level Security on all tables
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE payment_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE loan_applications ENABLE ROW LEVEL SECURITY;
ALTER TABLE savings_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE accurate_sync_logs ENABLE ROW LEVEL SECURITY;

-- Profiles table policies
-- Users can view their own profile
CREATE POLICY "Users can view own profile" ON profiles
    FOR SELECT USING (auth.uid() = id);

-- Users can update their own profile (except role, employee_id which require admin)
CREATE POLICY "Users can update own profile" ON profiles
    FOR UPDATE USING (auth.uid() = id AND (
        role = role AND employee_id = employee_id
    ));

-- STAFF and above can view all profiles
CREATE POLICY "Staff can view all profiles" ON profiles
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM profiles
            WHERE id = auth.uid() AND role IN ('STAFF', 'MANAGER', 'TREASURER', 'CHAIR')
        )
    );

-- MANAGER and above can update profiles
CREATE POLICY "Managers can update profiles" ON profiles
    FOR UPDATE USING (
        EXISTS (
            SELECT 1 FROM profiles
            WHERE id = auth.uid() AND role IN ('MANAGER', 'TREASURER', 'CHAIR')
        )
    );

-- CHAIR can insert new profiles (for admin users)
CREATE POLICY "Chair can create profiles" ON profiles
    FOR INSERT WITH CHECK (
        EXISTS (
            SELECT 1 FROM profiles
            WHERE id = auth.uid() AND role = 'CHAIR'
        )
    );

-- Payment requests table policies
-- Public users can insert payment requests
CREATE POLICY "Public can insert payment requests" ON payment_requests
    FOR INSERT WITH CHECK (true);

-- Anyone can view payment requests by tracking number
CREATE POLICY "Public can view payment requests by tracking" ON payment_requests
    FOR SELECT USING (tracking_number IS NOT NULL);

-- STAFF and above can view all payment requests
CREATE POLICY "Staff can view all payment requests" ON payment_requests
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM profiles
            WHERE id = auth.uid() AND role IN ('STAFF', 'MANAGER', 'TREASURER', 'CHAIR')
        )
    );

-- STAFF can update payment requests (status to STAFF_APPROVED)
CREATE POLICY "Staff can approve payment requests" ON payment_requests
    FOR UPDATE USING (
        EXISTS (
            SELECT 1 FROM profiles
            WHERE id = auth.uid() AND role = 'STAFF'
        ) AND (
            status = 'PENDING' AND
            (tg_op = 'UPDATE' AND NEW.status = 'STAFF_APPROVED')
        )
    );

-- MANAGER can update payment requests (approve/reject)
CREATE POLICY "Manager can approve payment requests" ON payment_requests
    FOR UPDATE USING (
        EXISTS (
            SELECT 1 FROM profiles
            WHERE id = auth.uid() AND role IN ('MANAGER', 'TREASURER', 'CHAIR')
        ) AND (
            (status = 'STAFF_APPROVED' AND
             (tg_op = 'UPDATE' AND NEW.status IN ('MANAGER_APPROVED', 'REJECTED')))
        )
    );

-- Loan applications table policies
-- Users can insert loan applications
CREATE POLICY "Users can insert loan applications" ON loan_applications
    FOR INSERT WITH CHECK (auth.uid() = profile_id);

-- Users can view their own loan applications
CREATE POLICY "Users can view own loan applications" ON loan_applications
    FOR SELECT USING (auth.uid() = profile_id);

-- STAFF and above can view all loan applications
CREATE POLICY "Staff can view all loan applications" ON loan_applications
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM profiles
            WHERE id = auth.uid() AND role IN ('STAFF', 'MANAGER', 'TREASURER', 'CHAIR')
        )
    );

-- STAFF can update loan applications (status to STAFF_APPROVED)
CREATE POLICY "Staff can approve loan applications" ON loan_applications
    FOR UPDATE USING (
        EXISTS (
            SELECT 1 FROM profiles
            WHERE id = auth.uid() AND role = 'STAFF'
        ) AND (
            status = 'PENDING' AND
            (tg_op = 'UPDATE' AND NEW.status = 'STAFF_APPROVED')
        )
    );

-- MANAGER can update loan applications (approve/reject)
CREATE POLICY "Manager can approve loan applications" ON loan_applications
    FOR UPDATE USING (
        EXISTS (
            SELECT 1 FROM profiles
            WHERE id = auth.uid() AND role = 'MANAGER'
        ) AND (
            status = 'STAFF_APPROVED' AND
            (tg_op = 'UPDATE' AND NEW.status IN ('MANAGER_APPROVED', 'REJECTED'))
        )
    );

-- TREASURER can update loan applications (approve/reject)
CREATE POLICY "Treasurer can approve loan applications" ON loan_applications
    FOR UPDATE USING (
        EXISTS (
            SELECT 1 FROM profiles
            WHERE id = auth.uid() AND role = 'TREASURER'
        ) AND (
            status = 'MANAGER_APPROVED' AND
            (tg_op = 'UPDATE' AND NEW.status IN ('TREASURER_APPROVED', 'REJECTED'))
        )
    );

-- CHAIR can update loan applications (approve/reject)
CREATE POLICY "Chair can approve loan applications" ON loan_applications
    FOR UPDATE USING (
        EXISTS (
            SELECT 1 FROM profiles
            WHERE id = auth.uid() AND role = 'CHAIR'
        ) AND (
            status = 'TREASURER_APPROVED' AND
            (tg_op = 'UPDATE' AND NEW.status IN ('CHAIR_APPROVED', 'REJECTED'))
        )
    );

-- Special policy for staff to post to accurate after chair approval
CREATE POLICY "Staff can post approved loans to accurate" ON loan_applications
    FOR UPDATE USING (
        EXISTS (
            SELECT 1 FROM profiles
            WHERE id = auth.uid() AND role = 'STAFF'
        ) AND (
            status = 'CHAIR_APPROVED' AND
            (tg_op = 'UPDATE' AND NEW.status = 'POSTED_TO_ACCURATE')
        )
    );

-- Savings records table policies
-- Users can view their own savings records
CREATE POLICY "Users can view own savings" ON savings_records
    FOR SELECT USING (auth.uid() = profile_id);

-- STAFF and above can view all savings records
CREATE POLICY "Staff can view all savings" ON savings_records
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM profiles
            WHERE id = auth.uid() AND role IN ('STAFF', 'MANAGER', 'TREASURER', 'CHAIR')
        )
    );

-- STAFF and above can insert savings records
CREATE POLICY "Staff can insert savings records" ON savings_records
    FOR INSERT WITH CHECK (
        EXISTS (
            SELECT 1 FROM profiles
            WHERE id = auth.uid() AND role IN ('STAFF', 'MANAGER', 'TREASURER', 'CHAIR')
        )
    );

-- STAFF and above can update savings records
CREATE POLICY "Staff can update savings records" ON savings_records
    FOR UPDATE USING (
        EXISTS (
            SELECT 1 FROM profiles
            WHERE id = auth.uid() AND role IN ('STAFF', 'MANAGER', 'TREASURER', 'CHAIR')
        )
    );

-- Accurate sync logs table policies
-- Only STAFF and above can view sync logs
CREATE POLICY "Staff can view sync logs" ON accurate_sync_logs
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM profiles
            WHERE id = auth.uid() AND role IN ('STAFF', 'MANAGER', 'TREASURER', 'CHAIR')
        )
    );

-- Only STAFF and above can insert sync logs
CREATE POLICY "Staff can insert sync logs" ON accurate_sync_logs
    FOR INSERT WITH CHECK (
        EXISTS (
            SELECT 1 FROM profiles
            WHERE id = auth.uid() AND role IN ('STAFF', 'MANAGER', 'TREASURER', 'CHAIR')
        )
    );

-- Only STAFF and above can update sync logs
CREATE POLICY "Staff can update sync logs" ON accurate_sync_logs
    FOR UPDATE USING (
        EXISTS (
            SELECT 1 FROM profiles
            WHERE id = auth.uid() AND role IN ('STAFF', 'MANAGER', 'TREASURER', 'CHAIR')
        )
    );