package cat.liceu.drawings.models;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

public class Drawing {
    private String id;
    private String parentId;
    private int versionNumber;
    private String name;
    private String ownerUsername;
    private List<GeometricFigure> figures = new ArrayList<>();
    private int width = 1200;
    private int height = 750;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;
    private boolean inTrash;
    private boolean isPublic;

    public Drawing() {
    }

    public Drawing(String id, String parentId, int versionNumber, String name, String ownerUsername,
                   List<GeometricFigure> figures, int width, int height, boolean isPublic) {
        this.id = id;
        this.parentId = parentId;
        this.versionNumber = versionNumber;
        this.name = name;
        this.ownerUsername = ownerUsername;
        this.figures = figures;
        this.width = width;
        this.height = height;
        this.isPublic = isPublic;
        this.createdAt = LocalDateTime.now();
        this.updatedAt = LocalDateTime.now();
    }

    public String getId() {
        return id;
    }

    public void setId(String id) {
        this.id = id;
    }

    public String getParentId() { return parentId; }
    public void setParentId(String parentId) { this.parentId = parentId; }

    public int getVersionNumber() { return versionNumber; }
    public void setVersionNumber(int versionNumber) { this.versionNumber = versionNumber; }

    public String getName() {
        return name;
    }

    public void setName(String name) {
        this.name = name;
    }

    public String getOwnerUsername() {
        return ownerUsername;
    }

    public void setOwnerUsername(String ownerUsername) {
        this.ownerUsername = ownerUsername;
    }

    public List<GeometricFigure> getFigures() {
        return figures;
    }

    public void setFigures(List<GeometricFigure> figures) {
        this.figures = figures;
    }

    public int getWidth() {
        return width;
    }

    public void setWidth(int width) {
        this.width = width;
    }

    public int getHeight() {
        return height;
    }

    public void setHeight(int height) {
        this.height = height;
    }

    public LocalDateTime getCreatedAt() {
        return createdAt;
    }

    public void setCreatedAt(LocalDateTime createdAt) {
        this.createdAt = createdAt;
    }

    public LocalDateTime getUpdatedAt() {
        return updatedAt;
    }

    public void setUpdatedAt(LocalDateTime updatedAt) {
        this.updatedAt = updatedAt;
    }

    public boolean isInTrash() {
        return inTrash;
    }

    public void setInTrash(boolean inTrash) {
        this.inTrash = inTrash;
    }

    public boolean isPublic() {
        return isPublic;
    }

    public void setPublic(boolean isPublic) {
        this.isPublic = isPublic;
    }
}