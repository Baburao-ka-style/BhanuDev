-- CreateTable
CREATE TABLE `jobs` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `title` VARCHAR(200) NOT NULL,
    `slug` VARCHAR(200) NOT NULL,
    `department` ENUM('Design', 'Workshop', 'Site', 'Operations') NOT NULL DEFAULT 'Design',
    `employmentType` ENUM('FullTime', 'PartTime', 'Contract', 'Internship') NOT NULL DEFAULT 'FullTime',
    `location` VARCHAR(150) NOT NULL DEFAULT 'Ahmedabad',
    `experience` VARCHAR(120) NOT NULL DEFAULT '',
    `summary` VARCHAR(500) NOT NULL DEFAULT '',
    `description` TEXT NOT NULL,
    `responsibilities` JSON NOT NULL,
    `requirements` JSON NOT NULL,
    `openings` INTEGER NOT NULL DEFAULT 1,
    `status` ENUM('draft', 'published') NOT NULL DEFAULT 'draft',
    `closesAt` DATETIME(3) NULL,
    `publishedAt` DATETIME(3) NULL,
    `sort_order` INTEGER NOT NULL DEFAULT 0,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `jobs_slug_key`(`slug`),
    INDEX `jobs_status_sort_order_idx`(`status`, `sort_order`),
    INDEX `jobs_department_idx`(`department`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
