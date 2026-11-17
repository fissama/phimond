-- P19b: hòm thư hệ thống theo nhân vật (thiết kế .ai/plan/phases/P19-items/P19-design.md §10).
-- Chỉ thêm bảng; không đổi bảng cũ. Thư không hết hạn (expires_at luôn NULL ở P19).
CREATE TABLE IF NOT EXISTS mail (
 id VARCHAR(64) PRIMARY KEY,
 character_id CHAR(32) NOT NULL,
 kind VARCHAR(24) NOT NULL,
 source_key VARCHAR(160) NOT NULL,
 title VARCHAR(120) NOT NULL,
 body VARCHAR(1000) NOT NULL DEFAULT '',
 attachments JSON NOT NULL,
 must_deliver BOOLEAN NOT NULL,
 created_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
 claimed_at DATETIME(6) NULL,
 claim_request_id VARCHAR(128) NULL,
 expires_at DATETIME(6) NULL,
 UNIQUE KEY uq_mail_source (character_id, source_key),
 INDEX idx_mail_open (character_id, claimed_at),
 FOREIGN KEY (character_id) REFERENCES characters(id)
) ENGINE=InnoDB;
CREATE TABLE IF NOT EXISTS admin_grants (
 id VARCHAR(64) PRIMARY KEY,
 operator VARCHAR(64) NOT NULL,
 reason VARCHAR(300) NOT NULL,
 character_id CHAR(32) NOT NULL,
 payload JSON NOT NULL,
 mail_id VARCHAR(64) NOT NULL,
 created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
 FOREIGN KEY (character_id) REFERENCES characters(id)
) ENGINE=InnoDB;
