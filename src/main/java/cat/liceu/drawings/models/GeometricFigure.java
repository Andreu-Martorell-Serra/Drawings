package cat.liceu.drawings.models;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

import java.util.ArrayList;
import java.util.List;

public class GeometricFigure {

    public static class Point {
        @Min(value = -DrawingLimits.MAX_COORDINATE, message = "Point X coordinate is out of range.")
        @Max(value = DrawingLimits.MAX_COORDINATE, message = "Point X coordinate is out of range.")
        private int x;

        @Min(value = -DrawingLimits.MAX_COORDINATE, message = "Point Y coordinate is out of range.")
        @Max(value = DrawingLimits.MAX_COORDINATE, message = "Point Y coordinate is out of range.")
        private int y;

        public Point() {
        }

        public Point(int x, int y) {
            this.x = x;
            this.y = y;
        }

        public int getX() { return x; }
        public void setX(int x) { this.x = x; }
        public int getY() { return y; }
        public void setY(int y) { this.y = y; }
    }

    @Size(max = DrawingLimits.MAX_NAME_LENGTH, message = "Figure name cannot exceed 255 characters.")
    private String name;

    @NotBlank(message = "Figure type is required.")
    @Pattern(regexp = DrawingLimits.FIGURE_TYPE_PATTERN, message = "Unsupported figure type.")
    private String type;

    @NotBlank(message = "Figure colour is required.")
    @Pattern(regexp = DrawingLimits.COLOR_PATTERN, message = "Figure colour must be a hexadecimal colour.")
    private String color;

    @Min(value = -DrawingLimits.MAX_COORDINATE, message = "Figure X coordinate is out of range.")
    @Max(value = DrawingLimits.MAX_COORDINATE, message = "Figure X coordinate is out of range.")
    private int x;

    @Min(value = -DrawingLimits.MAX_COORDINATE, message = "Figure Y coordinate is out of range.")
    @Max(value = DrawingLimits.MAX_COORDINATE, message = "Figure Y coordinate is out of range.")
    private int y;

    @Min(value = 0, message = "Figure size cannot be negative.")
    @Max(value = DrawingLimits.MAX_FIGURE_SIZE, message = "Figure size is too large.")
    private int size;

    @Valid
    @Size(max = DrawingLimits.MAX_POINTS_PER_FIGURE, message = "A figure has too many points.")
    private List<Point> points = new ArrayList<>();

    public GeometricFigure() {
    }

    public GeometricFigure(String name, String type, String color, int x, int y) {
        this.name = name;
        this.type = type;
        this.color = color;
        this.x = x;
        this.y = y;
    }

    public String getName() { return name; }
    public void setName(String name) { this.name = name; }

    public String getType() { return type; }
    public void setType(String type) { this.type = type; }

    public String getColor() { return color; }
    public void setColor(String color) { this.color = color; }

    public int getX() { return x; }
    public void setX(int x) { this.x = x; }

    public int getY() { return y; }
    public void setY(int y) { this.y = y; }

    public int getSize() { return size; }
    public void setSize(int size) { this.size = size; }

    public List<Point> getPoints() { return points; }
    public void setPoints(List<Point> points) { this.points = points; }
}