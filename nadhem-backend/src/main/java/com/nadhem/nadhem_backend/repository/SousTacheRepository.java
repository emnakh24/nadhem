package com.nadhem.nadhem_backend.repository;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

import com.nadhem.nadhem_backend.entity.Card;
import com.nadhem.nadhem_backend.entity.SousTache;

public interface SousTacheRepository extends JpaRepository<SousTache, Long>{
    List<SousTache> findByCard(Card card);
}
