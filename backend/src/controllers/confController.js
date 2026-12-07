import ConfService from "../services/ConfService.js";

export const getEtats = (req, res) => {
  try {
    res.json(ConfService.getEtats()); // Retourne uniquement le tableau "projects"
  } catch (err) {
    console.error("Erreur lors de la lecture du fichier :", err);
    res.status(500).json({ error: "Impossible de charger les etats." });
  }
};