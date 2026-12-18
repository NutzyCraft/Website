package com.nutzycraft.backend.config;

import org.springframework.boot.CommandLineRunner;
import org.springframework.stereotype.Component;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.context.annotation.Profile;
import org.springframework.jdbc.core.JdbcTemplate;

@Component
public class SchemaFixer implements CommandLineRunner {

    @Autowired
    private JdbcTemplate jdbcTemplate;

    @Override
    public void run(String... args) throws Exception {
        try {
            System.out.println("Running SchemaFixer to ensure columns exist...");

            // Add missing columns
            jdbcTemplate.execute("ALTER TABLE users ADD COLUMN IF NOT EXISTS active BOOLEAN DEFAULT true");
            jdbcTemplate.execute("ALTER TABLE users ADD COLUMN IF NOT EXISTS deleted BOOLEAN DEFAULT false");
            jdbcTemplate.execute("ALTER TABLE clients ADD COLUMN IF NOT EXISTS profile_image TEXT");
            jdbcTemplate.execute("ALTER TABLE clients ADD COLUMN IF NOT EXISTS banner_image TEXT");

            // Add KYC verification columns to freelancers
            jdbcTemplate.execute("ALTER TABLE freelancers ADD COLUMN IF NOT EXISTS kyc_status VARCHAR(32) DEFAULT 'NOT_SUBMITTED'");
            jdbcTemplate.execute("ALTER TABLE freelancers ADD COLUMN IF NOT EXISTS kyc_document_type VARCHAR(100)");
            jdbcTemplate.execute("ALTER TABLE freelancers ADD COLUMN IF NOT EXISTS kyc_document_number VARCHAR(100)");
            jdbcTemplate.execute("ALTER TABLE freelancers ADD COLUMN IF NOT EXISTS kyc_document_key TEXT");
            jdbcTemplate.execute("ALTER TABLE freelancers ADD COLUMN IF NOT EXISTS kyc_submitted_at TIMESTAMP");
            jdbcTemplate.execute("ALTER TABLE freelancers ADD COLUMN IF NOT EXISTS kyc_reviewed_at TIMESTAMP");
            jdbcTemplate.execute("ALTER TABLE freelancers ADD COLUMN IF NOT EXISTS kyc_rejection_reason TEXT");
            jdbcTemplate.execute("ALTER TABLE freelancers ADD COLUMN IF NOT EXISTS kyc_banner_dismissed BOOLEAN DEFAULT false");

            // Drop legacy password column since Clerk handles passwords now
            jdbcTemplate.execute("ALTER TABLE users DROP COLUMN IF EXISTS password");

            // Drop legacy is_verified column since Clerk handles verification now
            jdbcTemplate.execute("ALTER TABLE users DROP COLUMN IF EXISTS is_verified");

            System.out.println("SchemaFixer completed successfully.");
        } catch (Exception e) {
            System.err.println("SchemaFixer warning (can be ignored if columns exist): " + e.getMessage());
        }
    }
}
