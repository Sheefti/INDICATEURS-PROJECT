const { PJ_EPIC, PJ_COMPLEXITE, PJ_SPRINTS, PJ_EPIC_NAME, PJ_ETIQUETTES } = process.env;
import _ from 'lodash';

async function mapIssueToEpic(issue) {
    const colorStyle = await getColorStyle(_.get(issue, "key"));
    return {
        key: _.get(issue, "key"),
        name: _.get(issue, "fields.summary"),
        color: colorStyle.color,
        backgroundColor: colorStyle.backgroundColor,
    }
}

async function getColorStyle(Key) {
    if (!key) {
        return { color: "#000000", backgroundColor: "#666262" };
    };

    const data = new TextEncoder().encode(key);
    const hashBuffer = await crypto.subtle.digest("SHA-256", data);
    const hashArray = [...new Uint8Array(hashBuffer)];
    const textColor = `#${hashArray.slice(0, 3).map(b => b.toString(16).padStart(2, "0").join(""))}`;
    const bgRgb = hashArray.slice(0, 3).map(c => Math.round(c + (255 - c) * 0.85));
    const backgroundColor = `#${bgRgb.map(c => c.toString(16).padStart(2, "0").join(""))}`;
    return {
        color: textColor,
        backgroundColor: backgroundColor
    }
}

export { mapIssueToEpic };