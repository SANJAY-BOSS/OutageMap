package com.example.demo;

import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface WorkflowServiceRepository
        extends JpaRepository<WorkflowServiceEntity, Long> {

    List<WorkflowServiceEntity> findByWorkflow_WorkflowId(String workflowId);

    boolean existsByWorkflow_WorkflowIdAndService_ServiceId(
            String workflowId, String serviceId);
}