<?php
// api/reports.php
// GET  /reports.php?type=project&project_id=... -> project report
// GET  /reports.php?type=employee&user_id=...   -> employee report
// GET  /reports.php?type=department&dept=...    -> department report
// GET  /reports.php?type=management              -> management report

require __DIR__ . '/config.php';
session_start();

$method = $_SERVER['REQUEST_METHOD'];

if ($method === 'GET') {
    $actorId = requireLogin();
    $type = $_GET['type'] ?? '';
    
    if ($type === 'project') {
        $projectId = $_GET['project_id'] ?? '';
        
        $taskStmt = $pdo->prepare(
            'SELECT 
             COUNT(*) as total_tasks,
             COUNT(*) FILTER (WHERE status = \'Completed\') as completed,
             COUNT(*) FILTER (WHERE status != \'Completed\' AND due_date < CURRENT_DATE) as overdue,
             AVG(CASE WHEN status = \'Completed\' THEN 100 ELSE 0 END) as avg_progress
             FROM tasks WHERE project_id = :project_id'
        );
        $taskStmt->execute(['project_id' => $projectId]);
        $taskStats = $taskStmt->fetch();
        
        $timeStmt = $pdo->prepare(
            'SELECT 
             COALESCE(SUM(estimated_hours * 60 + estimated_minutes), 0) as estimated_minutes,
             COALESCE(SUM(actual_time_minutes), 0) as actual_minutes
             FROM tasks WHERE project_id = :project_id'
        );
        $timeStmt->execute(['project_id' => $projectId]);
        $timeStats = $timeStmt->fetch();
        
        respond([
            'task_stats' => $taskStats,
            'time_stats' => $timeStats,
        ]);
    }
    
    if ($type === 'employee') {
        $userId = $_GET['user_id'] ?? '';
        
        $taskStmt = $pdo->prepare(
            'SELECT 
             COUNT(*) as assigned_tasks,
             COUNT(*) FILTER (WHERE status = \'Completed\') as completed_tasks,
             COUNT(*) FILTER (WHERE status != \'Completed\' AND due_date < CURRENT_DATE) as overdue_tasks
             FROM task_assignees ta
             JOIN tasks t ON ta.task_id = t.id
             WHERE ta.user_id = :user_id'
        );
        $taskStmt->execute(['user_id' => $userId]);
        $taskStats = $taskStmt->fetch();
        
        $timeStmt = $pdo->prepare(
            'SELECT 
             COALESCE(SUM(estimated_hours * 60 + estimated_minutes), 0) as estimated_minutes,
             COALESCE(SUM(actual_time_minutes), 0) as actual_minutes
             FROM task_assignees ta
             JOIN tasks t ON ta.task_id = t.id
             WHERE ta.user_id = :user_id'
        );
        $timeStmt->execute(['user_id' => $userId]);
        $timeStats = $timeStmt->fetch();
        
        $completionRate = $taskStats['assigned_tasks'] > 0 
            ? round(($taskStats['completed_tasks'] / $taskStats['assigned_tasks']) * 100, 2) 
            : 0;
        
        respond([
            'task_stats' => $taskStats,
            'time_stats' => $timeStats,
            'completion_rate' => $completionRate,
        ]);
    }
    
    if ($type === 'department') {
        $dept = $_GET['dept'] ?? '';
        
        $taskStmt = $pdo->prepare(
            'SELECT 
             COUNT(*) as total_tasks,
             COUNT(*) FILTER (WHERE status = \'Completed\') as completed
             FROM task_assignees ta
             JOIN tasks t ON ta.task_id = t.id
             JOIN users u ON ta.user_id = u.id
             WHERE u.department = :dept'
        );
        $taskStmt->execute(['dept' => $dept]);
        $taskStats = $taskStmt->fetch();
        
        respond(['task_stats' => $taskStats]);
    }
    
    if ($type === 'management') {
        $projectStmt = $pdo->query(
            'SELECT 
             COUNT(*) as total_projects,
             COUNT(*) FILTER (WHERE status = \'Active\') as active_projects,
             COUNT(*) FILTER (WHERE status = \'Completed\') as completed_projects
             FROM projects'
        );
        $projectStats = $projectStmt->fetch();
        
        $taskStmt = $pdo->query(
            'SELECT 
             COUNT(*) as total_tasks,
             COUNT(*) FILTER (WHERE status = \'Completed\') as completed_tasks,
             COUNT(*) FILTER (WHERE status != \'Completed\' AND due_date < CURRENT_DATE) as overdue_tasks
             FROM tasks'
        );
        $taskStats = $taskStmt->fetch();
        
        respond([
            'project_stats' => $projectStats,
            'task_stats' => $taskStats,
        ]);
    }
    
    respond(['error' => 'Invalid report type'], 422);
}

respond(['error' => 'Method not allowed'], 405);