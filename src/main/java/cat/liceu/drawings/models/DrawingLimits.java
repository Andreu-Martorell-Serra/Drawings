package cat.liceu.drawings.models;

import java.util.Set;

/**
 * Shared limits for drawing data. They are used both by Bean Validation on
 * incoming requests and by the service layer, so the API and internal callers
 * enforce the same rules.
 */
public final class DrawingLimits {

    public static final int MAX_NAME_LENGTH = 255;
    public static final int MAX_CANVAS_SIZE = 4_000;
    public static final int MAX_FIGURES = 5_000;
    public static final int MAX_POINTS_PER_FIGURE = 20_000;
    public static final int MAX_TOTAL_POINTS = 200_000;
    public static final int MAX_COORDINATE = 1_000_000;
    public static final int MAX_FIGURE_SIZE = 1_000_000;

    public static final String FIGURE_TYPE_PATTERN =
            "(?i)CIRCLE|SQUARE|TRIANGLE|STAR|FREEHAND|POINTS";
    public static final String COLOR_PATTERN = "^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{4}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})$";

    public static final Set<String> FIGURE_TYPES =
            Set.of("CIRCLE", "SQUARE", "TRIANGLE", "STAR", "FREEHAND", "POINTS");

    private DrawingLimits() {
    }
}
