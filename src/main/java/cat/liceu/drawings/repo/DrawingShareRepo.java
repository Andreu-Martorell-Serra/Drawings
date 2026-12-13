package cat.liceu.drawings.repo;

import cat.liceu.drawings.dto.DrawingShareDTO;
import cat.liceu.drawings.models.SharePermission;

import java.util.List;

public interface DrawingShareRepo {
    boolean canRead(String id, String username);

    boolean canWrite(String id, String username);

    int share(String id, String ownerUsername, String username, SharePermission permission);

    int revoke(String id, String ownerUsername, String username);

    List<DrawingShareDTO> findByOwner(String ownerUsername);
}
