-- Migration number: 0002
-- Description: 走行距離（メートル）カラムを追加

ALTER TABLE routes ADD COLUMN distance_meters INTEGER;
