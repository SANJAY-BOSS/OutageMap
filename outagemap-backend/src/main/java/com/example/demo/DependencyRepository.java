
package com.example.demo;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface DependencyRepository
        extends JpaRepository<DependencyEntity, Long> {

    List<DependencyEntity> findByProvider_ServiceId(String serviceId);

    List<DependencyEntity> findByDependent_ServiceId(String serviceId);

    List<DependencyEntity> findByDependencyGroup(String dependencyGroup);
}
