<?php
// api/hierarchy.php
// ClickUp-style hierarchy API:
// Workspace -> Space -> Folder(Project) -> List -> Task -> Subtask

require __DIR__ . '/config.php';
session_start();

$method = $_SERVER['REQUEST_METHOD'];
$actorId = requireLogin();

function workspaceRole(PDO $pdo, string $workspaceId, string $userId): ?string {
    $s = $pdo->prepare('SELECT role FROM workspace_members WHERE workspace_id=:w AND user_id=:u');
    $s->execute(['w'=>$workspaceId,'u'=>$userId]);
    $r = $s->fetch();
    return $r['role'] ?? null;
}
function requireWorkspace(PDO $pdo, string $workspaceId, string $userId): string {
    $role = workspaceRole($pdo,$workspaceId,$userId);
    if (!$role) respond(['error'=>'You are not a member of this workspace'],403);
    return $role;
}
// A site-wide Admin (users.role = 'Admin', managed on the People page) should
// always be able to manage hierarchy, even in a workspace where the one-time
// migration only made the original owner a workspace 'Owner'/'Admin' and left
// everyone else as a plain workspace 'Member'. Without this, a global Admin
// can get blocked by "Only workspace admins can create hierarchy items" even
// though they're an Admin everywhere else in the app.
function isGlobalAdmin(PDO $pdo, string $userId): bool {
    $s = $pdo->prepare('SELECT role FROM users WHERE id=:id');
    $s->execute(['id'=>$userId]);
    $row = $s->fetch();
    return ($row['role'] ?? null) === 'Admin';
}
// True if the user can create/edit hierarchy items in this workspace: either
// their workspace-level role is Owner/Admin, or they're a global site Admin.
function canManageHierarchy(PDO $pdo, string $workspaceRole, string $userId): bool {
    return in_array($workspaceRole, ['Owner','Admin'], true) || isGlobalAdmin($pdo, $userId);
}
function body(): array { return input(); }

if ($method === 'GET') {
    $workspaceId = $_GET['workspace_id'] ?? null;

    // Return all workspaces the current user belongs to.
    $ws = $pdo->prepare(
        'SELECT w.id,w.name,w.description,w.owner_id,w.created_at,wm.role
         FROM workspaces w JOIN workspace_members wm ON wm.workspace_id=w.id
         WHERE wm.user_id=:u ORDER BY w.created_at'
    );
    $ws->execute(['u'=>$actorId]);
    $workspaces = $ws->fetchAll();

    if (!$workspaceId && $workspaces) $workspaceId = $workspaces[0]['id'];
    if (!$workspaceId) respond(['workspaces'=>[],'workspace'=>null,'spaces'=>[]]);

    requireWorkspace($pdo,$workspaceId,$actorId);

    $s=$pdo->prepare('SELECT * FROM spaces WHERE workspace_id=:w ORDER BY position,created_at');
    $s->execute(['w'=>$workspaceId]);
    $spaces=$s->fetchAll();

    $f=$pdo->prepare(
      'SELECT f.*,p.status,p.priority,p.progress,p.start_date,p.due_date
       FROM folders f JOIN projects p ON p.id=f.project_id
       WHERE f.space_id IN (SELECT id FROM spaces WHERE workspace_id=:w)
       ORDER BY f.position,f.created_at'
    );
    $f->execute(['w'=>$workspaceId]);
    $folders=$f->fetchAll();

    $l=$pdo->prepare(
      'SELECT l.* FROM lists l JOIN folders f ON f.id=l.folder_id
       JOIN spaces s ON s.id=f.space_id WHERE s.workspace_id=:w
       ORDER BY l.position,l.created_at'
    );
    $l->execute(['w'=>$workspaceId]);
    $lists=$l->fetchAll();

    respond([
      'workspaces'=>$workspaces,
      'workspace_id'=>$workspaceId,
      'workspace'=>$workspaces[array_search($workspaceId,array_column($workspaces,'id'))] ?? null,
      'spaces'=>$spaces,
      'folders'=>$folders,
      'lists'=>$lists
    ]);
}

if ($method === 'POST') {
    $b=body();
    $action=$b['action'] ?? '';

    if ($action==='create_workspace') {
        $name=trim($b['name'] ?? '');
        if ($name==='') respond(['error'=>'Workspace name is required'],422);
        $pdo->beginTransaction();
        try {
            $s=$pdo->prepare('INSERT INTO workspaces(name,description,owner_id) VALUES(:n,:d,:u) RETURNING *');
            $s->execute(['n'=>$name,'d'=>$b['description'] ?? null,'u'=>$actorId]);
            $w=$s->fetch();
            $m=$pdo->prepare("INSERT INTO workspace_members(workspace_id,user_id,role) VALUES(:w,:u,'Owner')");
            $m->execute(['w'=>$w['id'],'u'=>$actorId]);
            $pdo->commit();
            respond($w,201);
        } catch(Throwable $e) {
            $pdo->rollBack(); respondError('Could not create workspace', 500, $e);
        }
    }

    $workspaceId=$b['workspace_id'] ?? '';
    if (!$workspaceId) respond(['error'=>'workspace_id is required'],422);
    $role=requireWorkspace($pdo,$workspaceId,$actorId);
    if (!canManageHierarchy($pdo,$role,$actorId)) respond(['error'=>'Only workspace admins can create hierarchy items'],403);

    if ($action==='create_space') {
        $name=trim($b['name']??''); if(!$name) respond(['error'=>'Space name is required'],422);
        try {
            $s=$pdo->prepare('INSERT INTO spaces(workspace_id,name,description,icon,position) VALUES(:w,:n,:d,:i,:p) RETURNING *');
            $s->execute(['w'=>$workspaceId,'n'=>$name,'d'=>$b['description']??null,'i'=>$b['icon']??'▦','p'=>(int)($b['position']??0)]);
            respond($s->fetch(),201);
        } catch(Throwable $e) {
            respondError('Could not create space', 500, $e);
        }
    }

    if ($action==='create_folder') {
        $spaceId=$b['space_id']??''; if(!$spaceId) respond(['error'=>'space_id is required'],422);
        $s=$pdo->prepare('SELECT * FROM spaces WHERE id=:s AND workspace_id=:w');
        $s->execute(['s'=>$spaceId,'w'=>$workspaceId]); if(!$s->fetch()) respond(['error'=>'Space not found'],404);
        $name=trim($b['name']??''); if(!$name) respond(['error'=>'Folder/Project name is required'],422);
        $pdo->beginTransaction();
        try {
            $p=$pdo->prepare(
              "INSERT INTO projects(name,description,status,priority,start_date,due_date,owner_id,workspace_id,space_id)
               VALUES(:n,:d,:st,:pr,:sd,:dd,:u,:w,:s) RETURNING *"
            );
            $p->execute([
              'n'=>$name,'d'=>$b['description']??null,'st'=>$b['status']??'Active',
              'pr'=>$b['priority']??'Medium','sd'=>$b['start_date']??null,'dd'=>$b['due_date']??null,
              'u'=>$actorId,'w'=>$workspaceId,'s'=>$spaceId
            ]);
            $project=$p->fetch();
            $f=$pdo->prepare('INSERT INTO folders(space_id,project_id,name,position) VALUES(:s,:p,:n,:pos) RETURNING *');
            $f->execute(['s'=>$spaceId,'p'=>$project['id'],'n'=>$name,'pos'=>(int)($b['position']??0)]);
            $folder=$f->fetch();
            $pdo->prepare('UPDATE projects SET folder_id=:f WHERE id=:p')->execute(['f'=>$folder['id'],'p'=>$project['id']]);
            $m=$pdo->prepare("INSERT INTO project_members(project_id,user_id,role_in_project) VALUES(:p,:u,'Owner') ON CONFLICT DO NOTHING");
            $m->execute(['p'=>$project['id'],'u'=>$actorId]);
            $pdo->commit();
            respond(['folder'=>$folder,'project'=>$project],201);
        } catch(Throwable $e) {
            $pdo->rollBack(); respondError('Could not create folder/project', 500, $e);
        }
    }

    if ($action==='link_project_as_folder') {
        $projectId=$b['project_id']??''; $spaceId=$b['space_id']??'';
        if(!$projectId || !$spaceId) respond(['error'=>'project_id and space_id are required'],422);
        $s=$pdo->prepare('SELECT id FROM spaces WHERE id=:s AND workspace_id=:w');
        $s->execute(['s'=>$spaceId,'w'=>$workspaceId]); if(!$s->fetch()) respond(['error'=>'Space not found'],404);
        $p=$pdo->prepare('SELECT * FROM projects WHERE id=:p AND workspace_id=:w');
        $p->execute(['p'=>$projectId,'w'=>$workspaceId]); $project=$p->fetch(); if(!$project) respond(['error'=>'Project not found'],404);
        try {
            $existing=$pdo->prepare('SELECT * FROM folders WHERE project_id=:p'); $existing->execute(['p'=>$projectId]); $folder=$existing->fetch();
            if(!$folder){
                $ins=$pdo->prepare('INSERT INTO folders(space_id,project_id,name,position) VALUES(:s,:p,:n,0) RETURNING *');
                $ins->execute(['s'=>$spaceId,'p'=>$projectId,'n'=>$project['name']]); $folder=$ins->fetch();
            } else {
                $pdo->prepare('UPDATE folders SET space_id=:s,name=:n WHERE project_id=:p')->execute(['s'=>$spaceId,'n'=>$project['name'],'p'=>$projectId]);
                $folder=$pdo->query("SELECT * FROM folders WHERE project_id=".$pdo->quote($projectId))->fetch();
            }
            $pdo->prepare('UPDATE projects SET space_id=:s,folder_id=:f WHERE id=:p')->execute(['s'=>$spaceId,'f'=>$folder['id'],'p'=>$projectId]);
            $l=$pdo->prepare('SELECT * FROM lists WHERE folder_id=:f ORDER BY position,created_at LIMIT 1'); $l->execute(['f'=>$folder['id']]); $list=$l->fetch();
            if(!$list){
                $ins=$pdo->prepare('INSERT INTO lists(folder_id,name,description,position) VALUES(:f,:n,:d,0) RETURNING *');
                $ins->execute(['f'=>$folder['id'],'n'=>'General','d'=>'Default list']); $list=$ins->fetch();
            }
            $pdo->prepare('UPDATE tasks SET list_id=:l WHERE project_id=:p AND list_id IS NULL')->execute(['l'=>$list['id'],'p'=>$projectId]);
            respond(['folder'=>$folder,'list'=>$list],200);
        } catch(Throwable $e) {
            respondError('Could not link project as folder', 500, $e);
        }
    }

    if ($action==='create_list') {
        $folderId=$b['folder_id']??''; if(!$folderId) respond(['error'=>'folder_id is required'],422);
        $s=$pdo->prepare(
          'SELECT f.id FROM folders f JOIN spaces s ON s.id=f.space_id WHERE f.id=:f AND s.workspace_id=:w'
        );
        $s->execute(['f'=>$folderId,'w'=>$workspaceId]); if(!$s->fetch()) respond(['error'=>'Folder not found'],404);
        $name=trim($b['name']??''); if(!$name) respond(['error'=>'List name is required'],422);
        try {
            $ins=$pdo->prepare('INSERT INTO lists(folder_id,name,description,position) VALUES(:f,:n,:d,:p) RETURNING *');
            $ins->execute(['f'=>$folderId,'n'=>$name,'d'=>$b['description']??null,'p'=>(int)($b['position']??0)]);
            respond($ins->fetch(),201);
        } catch(Throwable $e) {
            respondError('Could not create list', 500, $e);
        }
    }

    if ($action==='add_member') {
        $userId=$b['user_id']??''; if(!$userId) respond(['error'=>'user_id is required'],422);
        try {
            $ins=$pdo->prepare("INSERT INTO workspace_members(workspace_id,user_id,role) VALUES(:w,:u,:r) ON CONFLICT(workspace_id,user_id) DO UPDATE SET role=EXCLUDED.role RETURNING *");
            $ins->execute(['w'=>$workspaceId,'u'=>$userId,'r'=>$b['role']??'Member']);
            respond($ins->fetch(),201);
        } catch(Throwable $e) {
            respondError('Could not add member', 500, $e);
        }
    }

    respond(['error'=>'Unknown hierarchy action'],400);
}

if ($method === 'PUT') {
    $b=body(); $workspaceId=$b['workspace_id']??($_GET['workspace_id']??'');
    if(!$workspaceId) respond(['error'=>'workspace_id is required'],422);
    $role=requireWorkspace($pdo,$workspaceId,$actorId);
    if(!canManageHierarchy($pdo,$role,$actorId)) respond(['error'=>'Only workspace admins can update hierarchy'],403);

    $type=$b['type']??''; $id=$b['id']??'';
    if(!$type || !$id) respond(['error'=>'type and id are required'],422);
    $map=['workspace'=>'workspaces','space'=>'spaces','folder'=>'folders','list'=>'lists'];
    if(!isset($map[$type])) respond(['error'=>'Unsupported hierarchy type'],400);
    $name=trim($b['name']??''); if(!$name) respond(['error'=>'name is required'],422);

    try {
        if($type==='workspace'){
            $s=$pdo->prepare('UPDATE workspaces SET name=:n,description=:d WHERE id=:id RETURNING *');
            $s->execute(['n'=>$name,'d'=>$b['description']??null,'id'=>$id]);
        } elseif($type==='space'){
            $s=$pdo->prepare('UPDATE spaces SET name=:n,description=:d,icon=:i WHERE id=:id AND workspace_id=:w RETURNING *');
            $s->execute(['n'=>$name,'d'=>$b['description']??null,'i'=>$b['icon']??'▦','id'=>$id,'w'=>$workspaceId]);
        } elseif($type==='folder'){
            $s=$pdo->prepare(
              'UPDATE folders f SET name=:n FROM spaces sp WHERE f.id=:id AND f.space_id=sp.id AND sp.workspace_id=:w RETURNING f.*'
            );
            $s->execute(['n'=>$name,'id'=>$id,'w'=>$workspaceId]);
            $pdo->prepare('UPDATE projects p SET name=:n WHERE p.folder_id=:f')->execute(['n'=>$name,'f'=>$id]);
        } else {
            $s=$pdo->prepare(
              'UPDATE lists l SET name=:n,description=:d FROM folders f JOIN spaces sp ON sp.id=f.space_id
               WHERE l.id=:id AND l.folder_id=f.id AND sp.workspace_id=:w RETURNING l.*'
            );
            $s->execute(['n'=>$name,'d'=>$b['description']??null,'id'=>$id,'w'=>$workspaceId]);
        }
    } catch(Throwable $e) {
        respondError('Could not update hierarchy item', 500, $e);
    }
    $row=$s->fetch(); if(!$row) respond(['error'=>'Not found'],404); respond($row);
}

respond(['error'=>'Method not allowed'],405);
