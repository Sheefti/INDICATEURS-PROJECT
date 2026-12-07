import ProjectService from "../services/ProjectService.js";
import ProjectServiceMappingSettings from "../services/ProjectServiceMappingSettings.js";

export const getAllProjects = async (req, res) => {
  try {
    res.json(await ProjectService.getAllProjects()); // Retourne uniquement le tableau "projects"
  } catch (err) {
    console.error("Erreur lors de la lecture du fichier :", err);
    res.status(500).json({ error: "Impossible de charger les projets." });
  }
};

// Nouvelle fonction pour récupérer un projet par ID
export const getProjectByKey = async (req, res) => {
  try {
    const { key } = req.params;
    const project = await ProjectService.getProjectByKey(key);
    if (!project) {
      return res.status(404).json({ error: "Projet non trouvé." });
    }
    res.json(project);
  } catch (err) {
    res.status(500).json({ error: "Erreur serveur." });
  }
};

export const updateProject = async (req, res) => {
  try {
    const { key } = req.params;
    const updatedProject = await ProjectService.updateProject(key, req.body);

    if(!updatedProject){
      return res.status(404).json({error: "Projet non trouvé"});
    }

    res.json(updatedProject);

  } catch(err){
    console.error(err);
    res.status(500).json({error:"Erreur serveur"});
  }
};

export const updateGeneralSettings = async (req, res) => {
    try {
        const { key } = req.params;
        const updatedProject = await ProjectService.updateGeneralSettings(key, req.body);
        if (!updatedProject) {
            return res.status(404).json({error: "Projet non trouvé"});
        }

        return res.json(updatedProject);

    } catch (error) {
        console.error("Erreur sauvegarde General Settings :", error);
        return res.status(400).json({error: error.message || "Erreur lors de la sauvegarde"});
    }
};

// Valide et sauvegarde la configuration du mapping et du Cycle Time d'un projet.
export const updateMappingSettings = async (req, res) => {
    try {
        const {key} = req.params;
        const updatedProject = await ProjectServiceMappingSettings.updateMappingSettings(key, req.body);
        if (!updatedProject) {
            return res.status(404).json({error: "Projet non trouvé"});
        }
        return res.json(updatedProject);

    } catch (error) {
        console.error("Erreur sauvegarde Mapping Settings :", error);
        return res.status(400).json({error: error.message || "Erreur lors de la sauvegarde du mapping"});
    }
};

export const createProject = async (req, res) => {
    try {
        const projectId = await ProjectService.createProject(req.body);
        res.status(201).json({message: "Projet créé avec succès", projectId});

    } catch (err) {
        console.error(err);
        res.status(500).json({error: "Impossible de créer le projet"});
    }
};

export const importProject = async (req, res) => {
    try {
        const result = await ProjectService.importProject(req.body.data, req.body.strategy, req.body.dryRun);
        res.status(201).json(result);

    } catch (error) {
        res.status(409).json({error: error.message});
    }
};

export const deleteProject = async (req, res) => {
    try {
        const { key } = req.params;
        const result = await ProjectService.deleteProject(key);
        res.json(result);

    } catch (error) {
        res.status(404).json({error: error.message});
    }
};