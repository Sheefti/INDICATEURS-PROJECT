import db from "../config/database.js";

class RatingIndicatorDAO {

    findProjectByKey(projectKey) {
        return db.prepare(`SELECT id, key, project_name FROM PROJECT WHERE key = ?`).get(projectKey);
    }

    create(projectId, indicatorData) {
        const transaction = db.transaction(() => {
            const indicatorResult = db.prepare(`INSERT INTO RATING_INDICATOR (project_id, title, normalized_title, type) VALUES (?, ?, ?, ?)`)
            .run(projectId, indicatorData.title, indicatorData.normalizedTitle, indicatorData.type);
            const indicatorId = Number(indicatorResult.lastInsertRowid);
            const insertAxis = db.prepare(`INSERT INTO RATING_AXIS (indicator_id, label, normalized_label, position) VALUES (?, ?, ?, ?)`);
            indicatorData.axes.forEach((axis, position) => {insertAxis.run(indicatorId, axis.label, axis.normalizedLabel, position);});
            return this.findById(indicatorId);
        });
        return transaction();
    }

    findAllByProjectIdAndType(projectId, type) {
        const indicators = db.prepare(`SELECT id, project_id, title, type, created_at FROM RATING_INDICATOR WHERE project_id = ? AND type = ?
            ORDER BY created_at ASC, id ASC`).all(projectId, type);
        return indicators.map((indicator) => {
            const axes = db.prepare(`SELECT id, label, position FROM RATING_AXIS WHERE indicator_id = ? ORDER BY position ASC`).all(indicator.id);
            return this.mapIndicator(indicator, axes);
        });
    }


    findById(indicatorId) {
        const indicator = db.prepare(`SELECT id, project_id, title, type, created_at FROM RATING_INDICATOR WHERE id = ?`).get(indicatorId);
        if (!indicator) {return null;}
        const axes = db.prepare(`SELECT id, label, position FROM RATING_AXIS WHERE indicator_id = ? ORDER BY position ASC`).all(indicatorId);
        return this.mapIndicator(indicator, axes);
    }

    findByIdAndProjectKey(indicatorId, projectKey) {
        const indicator = db.prepare(`
            SELECT ratingIndicator.id, ratingIndicator.project_id, ratingIndicator.title, ratingIndicator.type, ratingIndicator.created_at
            FROM RATING_INDICATOR ratingIndicator
            INNER JOIN PROJECT project ON project.id = ratingIndicator.project_id WHERE ratingIndicator.id = ? AND project.key = ?
        `).get(indicatorId, projectKey);

        if (!indicator) {return null;}
        const axes = db.prepare(`SELECT id, label, position FROM RATING_AXIS WHERE indicator_id = ? ORDER BY position ASC`).all(indicatorId);
        return this.mapIndicator(indicator, axes);
    }

    findAllByProjectKey(projectKey) {
        const indicators = db.prepare(`
            SELECT ratingIndicator.id, ratingIndicator.project_id, ratingIndicator.title, ratingIndicator.type, ratingIndicator.created_at
            FROM RATING_INDICATOR ratingIndicator
            INNER JOIN PROJECT project ON project.id = ratingIndicator.project_id WHERE project.key = ? ORDER BY ratingIndicator.created_at ASC, ratingIndicator.id ASC
        `).all(projectKey);

        if (indicators.length === 0) {return [];}
        const indicatorIds = indicators.map((indicator) => indicator.id);
        const placeholders = indicatorIds.map(() => "?").join(", ");
        const axes = db.prepare(`SELECT id, indicator_id, label, position FROM RATING_AXIS WHERE indicator_id IN (${placeholders}) ORDER BY indicator_id ASC,
            position ASC`).all(...indicatorIds);
        const axesByIndicatorId = new Map();
        axes.forEach((axis) => {
            if (!axesByIndicatorId.has(axis.indicator_id)) {
                axesByIndicatorId.set(axis.indicator_id, []);
            }

            axesByIndicatorId.get(axis.indicator_id).push(axis);
        });

        return indicators.map((indicator) => this.mapIndicator(indicator, axesByIndicatorId.get(indicator.id) || []));
    }

    hasEntries(indicatorId) {
        const entry = db.prepare(`SELECT 1 FROM RATING_ENTRY WHERE indicator_id = ? LIMIT 1`).get(indicatorId);
        return Boolean(entry);
    }

    updateIndicator(indicatorId, indicatorData, replaceAxes = false) {
        const transaction = db.transaction(() => {
            const updateResult = db.prepare(`UPDATE RATING_INDICATOR SET title = ?, normalized_title = ?, type = ? WHERE id = ?`)
            .run(indicatorData.title, indicatorData.normalizedTitle, indicatorData.type, indicatorId);
            if (updateResult.changes !== 1) {return null;}
            if (replaceAxes) {
                db.prepare(`DELETE FROM RATING_AXIS WHERE indicator_id = ?`).run(indicatorId);
                const insertAxisStatement = db.prepare(`INSERT INTO RATING_AXIS (indicator_id, label, normalized_label, position) VALUES (?, ?, ?, ?)`);
                indicatorData.axes.forEach((axis, position) => {insertAxisStatement.run( indicatorId, axis.label, axis.normalizedLabel, position);});
            }
            return this.findById(indicatorId);
        });
        return transaction();
    }

    deleteIndicator(indicatorId) {
        const result = db.prepare(`DELETE FROM RATING_INDICATOR WHERE id = ?`).run(indicatorId);
        return {deletedCount: result.changes};
    }

    findEntryByDate(indicatorId, entryDate) {
        return db.prepare(`SELECT id FROM RATING_ENTRY WHERE indicator_id = ? AND entry_date = ? LIMIT 1`).get(indicatorId, entryDate);
    }

    findEntryByIndicatorIdAndDate(indicatorId, entryDate) {
        const values = db.prepare(`
            SELECT ratingAxis.id AS axis_id, ratingAxis.label AS axis_label, ratingEntry.value FROM RATING_ENTRY ratingEntry
            INNER JOIN RATING_AXIS ratingAxis ON ratingAxis.id = ratingEntry.axis_id AND ratingAxis.indicator_id = ratingEntry.indicator_id
            WHERE ratingEntry.indicator_id = ? AND ratingEntry.entry_date = ? ORDER BY ratingAxis.position ASC
        `).all(indicatorId, entryDate);

        if (values.length === 0) {return null;}

        return {
            date: entryDate,
            values: values.map((axisValue) => ({
                axisId: axisValue.axis_id,
                axisLabel: axisValue.axis_label,
                value: axisValue.value
            }))
        };
    }

    createEntry(indicatorId, entryDate, values) {
        const transaction = db.transaction(() => {
            const insertEntryStatement = db.prepare(`INSERT INTO RATING_ENTRY (indicator_id, axis_id, entry_date, value) VALUES (?, ?, ?, ?)`);
            values.forEach((axisValue) => {insertEntryStatement.run(indicatorId, axisValue.axisId, entryDate, axisValue.value);});
            return this.findEntryByIndicatorIdAndDate(indicatorId, entryDate);
        });
        return transaction();
    }

    updateEntry(indicatorId, originalEntryDate, nextEntryDate, values) {
        const transaction = db.transaction(() => {
            const updateEntryStatement = db.prepare(`UPDATE RATING_ENTRY SET entry_date = ?, value = ? WHERE indicator_id = ? AND axis_id = ? AND entry_date = ?`);
            values.forEach((axisValue) => {
                const result = updateEntryStatement.run(nextEntryDate, axisValue.value, indicatorId, axisValue.axisId, originalEntryDate);
                if (result.changes !== 1) {
                    const error = new Error(`La valeur de l'axe ${axisValue.axisId} est introuvable pour le relevé`);
                    error.code = "RATING_ENTRY_ROW_NOT_FOUND";
                    throw error;
                }
            });
            return this.findEntryByIndicatorIdAndDate(indicatorId, nextEntryDate);
        });
        return transaction();
    }

    deleteEntry(indicatorId, entryDate) {
        const result = db.prepare(`DELETE FROM RATING_ENTRY WHERE indicator_id = ? AND entry_date = ?`).run(indicatorId, entryDate);
        return {deletedCount: result.changes};
    }

    findEntriesByIndicatorId(indicatorId) {
        const entries = db.prepare(`
            SELECT ratingEntry.id, ratingEntry.entry_date, ratingEntry.value, ratingAxis.id AS axis_id, ratingAxis.label AS axis_label, ratingAxis.position
            AS axis_position FROM RATING_ENTRY ratingEntry
            INNER JOIN RATING_AXIS ratingAxis ON ratingAxis.id = ratingEntry.axis_id AND ratingAxis.indicator_id = ratingEntry.indicator_id
            WHERE ratingEntry.indicator_id = ? ORDER BY ratingEntry.entry_date ASC, ratingAxis.position ASC
        `).all(indicatorId);

        const entriesByDate = new Map();
        entries.forEach((entry) => {
            if (!entriesByDate.has(entry.entry_date)) {
                entriesByDate.set(entry.entry_date, {date: entry.entry_date, values: []});
            }

            entriesByDate.get(entry.entry_date).values.push({axisId: entry.axis_id, axisLabel: entry.axis_label, value: entry.value});
        });
        return Array.from(entriesByDate.values());
    }

    findHistoryByIdAndProjectKey(indicatorId, projectKey) {
        const indicator = this.findByIdAndProjectKey(indicatorId, projectKey);
        if (!indicator) {return null;}
        return {...indicator, entries: this.findEntriesByIndicatorId(indicatorId)};
    }

    mapAxis(axis) {
        return {
            id: axis.id,
            label: axis.label,
            position: axis.position
        };
    }

    mapIndicator(indicator, axes) {
        return {
            id: indicator.id,
            projectId: indicator.project_id,
            title: indicator.title,
            type: indicator.type,
            createdAt: indicator.created_at,
            axes: axes.map((axis) => this.mapAxis(axis))
        };
    }
}

export default new RatingIndicatorDAO();