package cat.liceu.drawings.repo;

import cat.liceu.drawings.models.Drawing;
import java.util.List;

public interface DrawingRepo {
    void save(Drawing drawing);
    Drawing findById(String id);
    int setVisibility(String id, String ownerUsername, boolean isPublic);
    int copyDrawing(String sourceId, String newId, String newOwnerUsername, String newName);
    List<Drawing> findByUsername(String username);
    List<Drawing> findAllExceptUsername(String username);
    List<Drawing> findTrashByUsername(String username);
    void moveToTrashByIdAndUsername(String id, String username);
    void restoreByIdAndUsername(String id, String username);
    void deletePermanentlyByIdAndUsername(String id, String username);
    int findMaxVersionByParentId(String parentId);
    List<Drawing> findVersionsByParentId(String parentId);
}