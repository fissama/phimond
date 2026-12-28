-- P06-S03: bạn bè, chặn và báo xấu, theo nhân vật. Chỉ thêm bảng, không đổi bảng cũ.
-- relations: 'request' = character_id đã mời other_id, 'friend' = hai chiều, luôn đủ hai dòng.
CREATE TABLE IF NOT EXISTS relations (
 character_id CHAR(32) NOT NULL,
 other_id CHAR(32) NOT NULL,
 kind VARCHAR(8) NOT NULL,
 created_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
 PRIMARY KEY (character_id, other_id),
 INDEX idx_relations_other (other_id, kind),
 FOREIGN KEY (character_id) REFERENCES characters(id) ON DELETE CASCADE,
 FOREIGN KEY (other_id) REFERENCES characters(id) ON DELETE CASCADE
) ENGINE=InnoDB;
CREATE TABLE IF NOT EXISTS blocks (
 character_id CHAR(32) NOT NULL,
 other_id CHAR(32) NOT NULL,
 created_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
 PRIMARY KEY (character_id, other_id),
 INDEX idx_blocks_other (other_id),
 FOREIGN KEY (character_id) REFERENCES characters(id) ON DELETE CASCADE,
 FOREIGN KEY (other_id) REFERENCES characters(id) ON DELETE CASCADE
) ENGINE=InnoDB;
-- context: những câu gần nhất của người bị báo mà người báo đã thấy. Chat thường không được lưu.
CREATE TABLE IF NOT EXISTS chat_reports (
 id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
 reporter_id CHAR(32) NOT NULL,
 target_id CHAR(32) NOT NULL,
 context JSON NOT NULL,
 created_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
 INDEX idx_reports_target (target_id, created_at),
 FOREIGN KEY (reporter_id) REFERENCES characters(id) ON DELETE CASCADE,
 FOREIGN KEY (target_id) REFERENCES characters(id) ON DELETE CASCADE
) ENGINE=InnoDB;
