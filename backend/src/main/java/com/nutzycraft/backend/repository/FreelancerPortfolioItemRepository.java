package com.nutzycraft.backend.repository;

import com.nutzycraft.backend.entity.FreelancerPortfolioItem;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface FreelancerPortfolioItemRepository extends JpaRepository<FreelancerPortfolioItem, Long> {

    List<FreelancerPortfolioItem> findByFreelancer_IdOrderByCreatedAtDescIdDesc(Long freelancerId);

    List<FreelancerPortfolioItem> findByFreelancer_User_IdOrderByCreatedAtDescIdDesc(Long userId);

    Optional<FreelancerPortfolioItem> findByIdAndFreelancer_Id(Long id, Long freelancerId);

    void deleteByFreelancer_Id(Long freelancerId);
}
