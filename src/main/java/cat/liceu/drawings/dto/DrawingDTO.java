package cat.liceu.drawings.dto;

import cat.liceu.drawings.models.DrawingLimits;
import cat.liceu.drawings.models.GeometricFigure;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.Size;

import java.util.List;

public class DrawingDTO {

    @Size(max = 36, message = "Drawing identifier is too long.")
    private String id;

    @Size(max = DrawingLimits.MAX_NAME_LENGTH, message = "Drawing name cannot exceed 255 characters.")
    private String name;

    @Valid
    @Size(max = DrawingLimits.MAX_FIGURES, message = "A drawing has too many figures.")
    private List<GeometricFigure> figures;

    @Min(value = 1, message = "Canvas width must be at least 1.")
    @Max(value = DrawingLimits.MAX_CANVAS_SIZE, message = "Canvas width is too large.")
    private int width = 1200;

    @Min(value = 1, message = "Canvas height must be at least 1.")
    @Max(value = DrawingLimits.MAX_CANVAS_SIZE, message = "Canvas height is too large.")
    private int height = 750;

    private Integer expectedVersion;

    public String getId() { return id; }
    public void setId(String id) { this.id = id; }

    public String getName() { return name; }
    public void setName(String name) { this.name = name; }

    public List<GeometricFigure> getFigures() { return figures; }
    public void setFigures(List<GeometricFigure> figures) { this.figures = figures; }

    public int getWidth() { return width; }
    public void setWidth(int width) { this.width = width; }

    public int getHeight() { return height; }
    public void setHeight(int height) { this.height = height; }

    public Integer getExpectedVersion() { return expectedVersion; }
    public void setExpectedVersion(Integer expectedVersion) { this.expectedVersion = expectedVersion; }
}