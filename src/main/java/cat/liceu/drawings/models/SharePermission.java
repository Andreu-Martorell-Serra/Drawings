package cat.liceu.drawings.models;

import cat.liceu.drawings.exception.DrawingException;

import java.util.Locale;

public enum SharePermission {
    READ,
    WRITE;

    public static SharePermission from(String value) {
        if (value == null || value.isBlank()) {
            throw new DrawingException("Permission must be READ or WRITE.");
        }
        try {
            return valueOf(value.trim().toUpperCase(Locale.ROOT));
        } catch (IllegalArgumentException exception) {
            throw new DrawingException("Permission must be READ or WRITE.");
        }
    }
}
