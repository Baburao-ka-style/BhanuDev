/*
  Warnings:

  - You are about to drop the column `category` on the `projects` table. All the data in the column will be lost.

*/
-- DropIndex
DROP INDEX `projects_category_idx` ON `projects`;

-- AlterTable
ALTER TABLE `blogs` ADD COLUMN `kind` VARCHAR(60) NOT NULL DEFAULT 'Practice';

-- AlterTable
ALTER TABLE `projects` DROP COLUMN `category`,
    ADD COLUMN `discipline` ENUM('Residential', 'Hospitality', 'Workplace', 'Retail') NOT NULL DEFAULT 'Residential',
    ADD COLUMN `year` INTEGER NULL;

-- CreateIndex
CREATE INDEX `projects_discipline_idx` ON `projects`(`discipline`);
