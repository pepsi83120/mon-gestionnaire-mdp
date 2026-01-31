const express = require('express');
const bodyParser = require('body-parser');
const fs = require('fs');
const path = require('path');

const app = express();
const port = 3000;

// Middleware
app.use(bodyParser.json());
app.use(express.static(path.join(__dirname)));

// Fichier de données
const DATA_FILE = path.join(__dirname, 'motsdepasse.json');

// Helpers lecture/écriture
function lireDonnees() {
    try {
        if (fs.existsSync(DATA_FILE)) {
            const contenu = fs.readFileSync(DATA_FILE, 'utf8');
            return JSON.parse(contenu);
        }
        return [];
    } catch (err) {
        console.error('Erreur lecture JSON:', err.message);
        return [];
    }
}

function ecrireDonnees(data) {
    try {
        // Tri par service (insensible à la casse)
        data.sort((a, b) => a.service.toLowerCase().localeCompare(b.service.toLowerCase()));
        fs.writeFileSync(DATA_FILE, JSON.stringify(data, null, 2), 'utf8');
    } catch (err) {
        console.error('Erreur écriture JSON:', err.message);
        throw err;
    }
}

// Route principale
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'index.html'));
});

// Ajouter un compte avec ID unique
app.post('/api/sauvegarder', (req, res) => {
    try {
        const { service, identifiant, password } = req.body;

        if (!service || !identifiant || !password) {
            return res.status(400).send('Tous les champs sont obligatoires');
        }

        let motsDePasse = lireDonnees();

        // Trouver le prochain ID
        const ids = motsDePasse.map(item => item.id || 0);
        const maxId = ids.length > 0 ? Math.max(...ids) : 0;
        const newId = maxId + 1;

        motsDePasse.push({
            id: newId,
            service: service.trim(),
            identifiant: identifiant.trim(),
            password: password,
            dateAjout: new Date().toISOString()
        });

        ecrireDonnees(motsDePasse);

        res.send('Compte sécurisé avec succès');
    } catch (err) {
        console.error(err);
        res.status(500).send('Erreur lors de la sauvegarde');
    }
});

// Liste complète (avec ID et password)
app.get('/api/liste', (req, res) => {
    try {
        const motsDePasse = lireDonnees();
        res.json(motsDePasse);
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Impossible de lire la liste' });
    }
});

// Supprimer un compte par ID
app.delete('/api/supprimer/:id', (req, res) => {
    try {
        const idToDelete = parseInt(req.params.id, 10);
        let motsDePasse = lireDonnees();

        const initialLength = motsDePasse.length;
        motsDePasse = motsDePasse.filter(item => item.id !== idToDelete);

        if (motsDePasse.length === initialLength) {
            return res.status(404).send('Compte non trouvé');
        }

        ecrireDonnees(motsDePasse);
        res.send('Compte supprimé');
    } catch (err) {
        console.error(err);
        res.status(500).send('Erreur lors de la suppression');
    }
});

app.listen(port, () => {
    console.log(`Serveur démarré → http://localhost:${port}`);
    console.log(`Fichier de stockage : ${DATA_FILE}`);
});