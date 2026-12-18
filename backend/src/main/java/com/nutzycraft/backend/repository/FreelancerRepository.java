package com.nutzycraft.backend.repository;

import com.nutzycraft.backend.entity.Freelancer;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface FreelancerRepository extends JpaRepository<Freelancer, Long> {
    List<Freelancer> findByTitleContainingIgnoreCase(String title);

    List<Freelancer> findBySkillsContaining(String skill);

    java.util.Optional<Freelancer> findByUser_Email(String email);

    java.util.Optional<Freelancer> findByUser_Id(Long id);

    List<Freelancer> findByKycStatusIsNotNullAndKycStatusNotIgnoreCase(String kycStatus);

    long countByKycStatusIgnoreCase(String kycStatus);
}
