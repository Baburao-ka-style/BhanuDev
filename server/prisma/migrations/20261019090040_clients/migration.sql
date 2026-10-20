-- CreateTable
CREATE TABLE `clients` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `name` VARCHAR(150) NOT NULL,
    `slug` VARCHAR(200) NOT NULL,
    `caption` VARCHAR(150) NOT NULL DEFAULT '',
    `logo` VARCHAR(1000) NOT NULL DEFAULT '',
    `status` ENUM('draft', 'published') NOT NULL DEFAULT 'draft',
    `sort_order` INTEGER NOT NULL DEFAULT 0,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `clients_slug_key`(`slug`),
    INDEX `clients_status_sort_order_idx`(`status`, `sort_order`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- Backfill: until now the marquee was built from the client field on published
-- projects, so carry those names over as published clients and the home page
-- looks the same the moment this runs. One row per name, captioned from its
-- first project, in project order. Placeholder names were filtered out of the
-- marquee before and are left out here too.
INSERT IGNORE INTO `clients` (`name`, `slug`, `caption`, `status`, `sort_order`, `updatedAt`)
SELECT
    t.`trimmed`,
    TRIM(BOTH '-' FROM LOWER(REGEXP_REPLACE(t.`trimmed`, '[^A-Za-z0-9]+', '-'))),
    CONCAT_WS('. ', t.`discipline`, NULLIF(t.`location`, '')),
    'published',
    ROW_NUMBER() OVER (ORDER BY t.`sort_order`, t.`id`) - 1,
    CURRENT_TIMESTAMP(3)
FROM (
    SELECT
        p.*,
        TRIM(p.`client`) AS `trimmed`,
        ROW_NUMBER() OVER (PARTITION BY TRIM(p.`client`) ORDER BY p.`sort_order`, p.`id`) AS `rn`
    FROM `projects` p
    WHERE p.`status` = 'published'
      AND TRIM(p.`client`) <> ''
      AND LOWER(TRIM(p.`client`)) NOT IN ('private client', 'private', 'confidential', 'undisclosed')
) t
WHERE t.`rn` = 1;
