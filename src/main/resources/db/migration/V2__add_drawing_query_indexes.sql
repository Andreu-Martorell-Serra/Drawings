CREATE INDEX idx_drawings_parent_version
    ON drawings (parent_id, version_number);

CREATE INDEX idx_drawings_owner_trash_updated
    ON drawings (owner_username, in_trash, updated_at);
