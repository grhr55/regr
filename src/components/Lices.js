const express = require('express');
const mongoose = require('mongoose');
const app = express();
const cors = require('cors');
const dotenv = require('dotenv');

app.use(cors());
app.use(express.json());
dotenv.config();

mongoose.connect(process.env.MONGODB_URI)
  .then(() => console.log('успешно подключ'))
  .catch(err => console.log('Ошибка подключения к MongoDB:', err));

const LiceSchema = new mongoose.Schema({
  ip: { type: String, required: true, unique: true },
  reaction: { type: String, enum: ["like", "dislike", null], default: null },
  coments: { type: String }
}, { timestamps: true });

const Lices = mongoose.model('Lices', LiceSchema);

// получить все лайки/дизы
app.get('/lice', async (req, res) => {
  try {
    const reactions = await Lices.find();
    res.status(200).json(reactions);
  } catch (error) {
    res.status(400).json({ message: "Ошибка сервера" });
  }
});

// обновить/создать реакцию по IP
app.post('/reaction', async (req, res) => {
  try {
    const ip = req.ip || req.headers["x-forwarded-for"]?.split(',')[0] || "unknown";
    const { action } = req.body; 

    let user = await Lices.findOne({ ip });

    if (!user) {
      user = new Lices({ ip, reaction: null });
    }

    if (action === "like") {
      user.reaction = user.reaction === "like" ? null : "like";
    } else if (action === "dislike") {
      user.reaction = user.reaction === "dislike" ? null : "dislike";
    }

    await user.save();

    // считаем общее количество
    const likes = await Lices.countDocuments({ reaction: "like" });
    const dislikes = await Lices.countDocuments({ reaction: "dislike" });

    res.json({
      likes,
      dislikes,
      userReaction: user.reaction
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Ошибка сервера' });
  }
});

module.exports = app;
