package cat.liceu.drawings.repo;

import cat.liceu.drawings.dto.DrawingShareDTO;

import java.util.List;

public interface DrawingShareRepo {
    boolean canRead(String id, String username);
    boolean canWrite(String id, String username);
    int shareWithUser(String id, String ownerUsername, String username, String permission);
    int revokeShare(String id, String ownerUsername, String username);
    List<DrawingShareDTO> findSharesByOwnerUsername(String ownerUsername);
}