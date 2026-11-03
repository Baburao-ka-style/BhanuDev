-- The project categories become Residential, Commercial, Hospitality and
-- Additional. Offices (Workplace) are Commercial; retail goes to Additional,
-- which holds everything outside the first three.

-- Widen the column to hold the old and the new names at once.
ALTER TABLE `projects` MODIFY `discipline` ENUM('Residential', 'Hospitality', 'Workplace', 'Retail', 'Commercial', 'Additional') NOT NULL DEFAULT 'Residential';

-- Move every project to its new name.
UPDATE `projects` SET `discipline` = 'Commercial' WHERE `discipline` = 'Workplace';
UPDATE `projects` SET `discipline` = 'Additional' WHERE `discipline` = 'Retail';

-- Narrow it to the four, in the order the site lists them.
ALTER TABLE `projects` MODIFY `discipline` ENUM('Residential', 'Commercial', 'Hospitality', 'Additional') NOT NULL DEFAULT 'Residential';
