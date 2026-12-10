package com.nutzycraft.backend.repository;

import com.nutzycraft.backend.entity.SupportMessage;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface SupportMessageRepository extends JpaRepository<SupportMessage, Long> {
    void deleteBySender_Id(Long senderId);
}
