import fs from 'fs';
import { fileURLToPath } from 'url';
import _ from 'lodash';

const projectsFilePath = fileURLToPath(new URL('../../data/projects.json', import.meta.url));

class ConfService {
    getEtats() {
        const rawData = fs.readFileSync(projectsFilePath, 'utf-8');
        const data = JSON.parse(rawData);
        return _.get(data, 'etats');
    }
}

export default new ConfService();