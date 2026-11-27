/*
  ============================================================================
  KANGRA VALLEY — NPC Dialogues & Hindi Web Speech Synthesis
  File: src/dialogue.js
  ============================================================================
  What this file does:
  Holds all bilingual Hindi/Pahadi + English character dialogues and voices
  them aloud using the browser's built-in Web Speech API (hi-IN):
  - Pandit Sharma Ji (Riverside Mandir)
  - Lama Tenzin (Hilltop Bodh Math)
  - Meera Didi (Kath-Kuni Cottage & Hot Kangri Siddu)
  - Chacha Ji (Roadside Pahadi Chai Tapri)
  - Lala Ji (Valley Kiryana Store & Sheru's Biscuits)
  - Farmer Arjun (Meadow & Terraced Fields)
  - Traveler Kabir (Wooden Arch Bridge)

  Where you can customize things:
  - Add or edit any character's lines inside NPC_DIALOGUES below.
  - Adjust voice speed/pitch inside VOICE_PROFILES below.
  ==========================================================================
*/

export const NPC_DIALOGUES = {
  pandit_ji: {
    name: 'Pandit Sharma Ji',
    voiceType: 'pandit',
    lines: [
      {
        hindiRoman: 'Jai Mata Di beta! Aao, darshan karo. Pahaadon ki yatra kaisi chal rahi hai?',
        english: 'Hail the Mother Goddess, child! Come, take blessings. How is your mountain journey going?'
      },
      {
        hindiRoman: 'Yeh lo Mata ka prasad—gur aur chana, aur maathe par tilak lagao. Aage ka raasta mangalmay hoga.',
        english: 'Take this blessed offering—jaggery and roasted chickpeas, and apply this tilak. Your path ahead will be auspicious.'
      }
    ]
  },
  lama_ji: {
    name: 'Lama Tenzin',
    voiceType: 'lama',
    lines: [
      {
        hindiRoman: 'Tashi Delek! Shanti se baitho. Dhauladhar ki hawaon mein mann ko halka karo.',
        english: 'Blessings! Sit in peace. Let your mind feel light in the Dhauladhar winds.'
      },
      {
        hindiRoman: 'Upar viewpoint par jaane se pehle thoda ruko, gehri saans lo. Jaldi karne se raaste ki khoobsurati chhoot jaati hai.',
        english: 'Before heading up to the viewpoint, pause and take a deep breath. Rushing makes you miss the beauty of the path.'
      }
    ]
  },
  meera_siddu: {
    name: 'Meera Didi',
    voiceType: 'meera',
    lines: [
      {
        hindiRoman: 'Arre beta, Siddu khaoge kya? Garma-garam Kangri Siddu taiyaar hai—akhrot aur desi ghee ke saath!',
        english: 'Child, will you eat Siddu? Piping hot Kangri Siddu is ready—stuffed with walnuts and pure desi ghee!'
      },
      {
        hindiRoman: 'Kaisa laga? Ab seedha Bodh Math viewpoint tak bina thake chadh jaoge!',
        english: 'How was it? Now you will climb straight to the Bodh Math viewpoint without getting tired!'
      }
    ]
  },
  chai_tapri: {
    name: 'Chacha Ji',
    voiceType: 'chacha',
    lines: [
      {
        hindiRoman: 'Arre ruko ruko! Thandi hawa chal rahi hai, ek adrak-elaichi wali kadak chai pee ke jaao!',
        english: 'Hey stop, stop! A cool breeze is blowing—drink a strong ginger-cardamom tea before you go!'
      },
      {
        hindiRoman: 'Arre bhaiji, thand bohot hai! Ek garam masala chai aur pahadi Maggi laga doon?',
        english: 'Hey brother, it is chilly! Shall I make a hot masala chai and mountain Maggi?'
      }
    ]
  },
  lala_ji_kiryana: {
    name: 'Lala Ji',
    voiceType: 'lala',
    lines: [
      {
        hindiRoman: 'Namaste ji! Bataiye kya chahiye? Pahaadi shahad hai, bhuna chana hai, ya Sheru ke liye biscuit?',
        english: 'Greetings! What would you like? We have mountain honey, roasted chickpeas, or biscuits for Sheru?'
      },
      {
        hindiRoman: 'Aaram se dekho beta, sab apna hi maal hai. Bas Sheru ko biscuit khilana mat bhoolna!',
        english: 'Look around comfortably, child, it is all local goods. Just do not forget to feed Sheru a biscuit!'
      }
    ]
  },
  farmer_arjun: {
    name: 'Farmer Arjun',
    voiceType: 'arjun',
    lines: [
      {
        hindiRoman: 'Ram-Ram bhaiji! Dekho aaj Dhauladhar par kitni pyaari dhoop khili hai. Thodi der bench par baith kar aaram kar lo.',
        english: 'Greetings brother! Look how lovely the sunshine is on Dhauladhar today. Sit on the wooden bench and rest awhile.'
      },
      {
        hindiRoman: 'Meri bhedon ka aaj baa-d hair day chal raha hai—sirf biscuit aur pyaar se maanti hain!',
        english: 'My sheep are having a baa-d hair day today—they only listen for snacks and affection!'
      }
    ]
  },
  traveler_kabir: {
    name: 'Traveler Kabir',
    voiceType: 'default',
    lines: [
      {
        hindiRoman: 'Dekho is saaf nadi mein rangeen machhliyan! Paani mein utar kar dekho, aur aage Jhula Pul par bhi jao.',
        english: 'Look at the colorful fish in this clear stream! Wade right in, and visit the swaying Jhula Pul bridge too.'
      },
      {
        hindiRoman: 'Pul paar karke Meera Didi ka garam Siddu khao, phir upar Bodh Math se poori Kangra Valley dekho!',
        english: 'Cross the bridge for Meera Didi\'s hot Siddu, then hike up to Bodh Math to see all of Kangra Valley!'
      }
    ]
  }
};

const VOICE_PROFILES = {
  lama: { rate: 0.82, pitch: 0.85 },
  meera: { rate: 1.02, pitch: 1.2 },
  pandit: { rate: 0.9, pitch: 0.95 },
  lala: { rate: 0.95, pitch: 1.05 },
  chacha: { rate: 0.96, pitch: 1.0 },
  arjun: { rate: 0.94, pitch: 0.98 },
  default: { rate: 0.95, pitch: 1.0 }
};

/**
 * Speaks an NPC line aloud in natural Hindi (hi-IN) if browser TTS & sound are enabled.
 */
export function speakNPC(text, npcType = 'default', soundEnabled = true) {
  if (!soundEnabled || !('speechSynthesis' in window)) return;
  try {
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    utter.lang = 'hi-IN';

    const voices = window.speechSynthesis.getVoices();
    const hindiVoice =
      voices.find((v) => v.lang === 'hi-IN' && v.name.includes('Google')) ||
      voices.find((v) => v.lang && v.lang.startsWith('hi'));
    if (hindiVoice) utter.voice = hindiVoice;

    const profile = VOICE_PROFILES[npcType] || VOICE_PROFILES.default;
    utter.rate = profile.rate;
    utter.pitch = profile.pitch;
    utter.volume = 0.88;
    window.speechSynthesis.speak(utter);
  } catch {
    // Gracefully ignore if speech synthesis is restricted
  }
}

export function stopNPCSpeech() {
  if ('speechSynthesis' in window) {
    try {
      window.speechSynthesis.cancel();
    } catch {
      // Ignore
    }
  }
}

