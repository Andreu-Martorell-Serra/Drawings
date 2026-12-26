package cat.liceu.drawings.repo;

import cat.liceu.drawings.models.Drawing;

import java.util.List;

public interface DrawingRepo {
    void save(Drawing drawing);

    Drawing findById(String id);

    Drawing findLatestByParentId(String parentId);

    int setVisibility(String id, String ownerUsername, boolean isPublic);

    int copy(String sourceId, String newId, String newOwnerUsername, String newName);

    List<Drawing> findByOwner(String username);

    List<Drawing> findVisibleTo(String username);

    List<Drawing> findTrashByOwner(String username);

    void moveToTrash(String id, String username);

    void restore(String id, String username);

    void deletePermanently(String id, String username);

    int lockFamilyAndFindMaxVersion(String parentId);

    List<Drawing> findVersions(String parentId);
}
