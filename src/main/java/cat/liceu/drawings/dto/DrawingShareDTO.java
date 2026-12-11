package cat.liceu.drawings.dto;

public class DrawingShareDTO {
    private final String parentId;
    private final String username;
    private final String permission;

    public DrawingShareDTO(String parentId, String username, String permission) {
        this.parentId = parentId;
        this.username = username;
        this.permission = permission;
    }

    public String getParentId() {
        return parentId;
    }

    public String getUsername() {
        return username;
    }

    public String getPermission() {
        return permission;
    }
}