export const flagSource = 'https://flagpedia.net/download/images';
export const avatarSource = 'https://github.com/microsoft/fluentui-emoji';
export const avatarLicensePath = 'avatars/LICENSE.txt';
export const projectAuthor = 'Robert Walczyński';

const copy = {
  pl: ['Zasoby wspólne', 'Miniatury flag w wyborze języka pochodzą z Flagpedii i powstały na podstawie materiałów z Wikimedia Commons. Są dostępne w domenie publicznej.', 'Źródło i warunki użycia'],
  en: ['Shared assets', 'The flags in the language picker come from Flagpedia and are based on Wikimedia Commons artwork. The images are in the public domain.', 'Source and terms of use'],
  de: ['Gemeinsame Ressourcen', 'Die Flaggen in der Sprachauswahl stammen von Flagpedia und basieren auf Vorlagen aus Wikimedia Commons. Die Bilder sind gemeinfrei.', 'Quelle und Nutzungsbedingungen'],
  es: ['Recursos compartidos', 'Las banderas del selector de idioma proceden de Flagpedia y se basan en imágenes de Wikimedia Commons. Están en el dominio público.', 'Fuente y condiciones de uso'],
  fr: ['Ressources communes', 'Les drapeaux du sélecteur de langue proviennent de Flagpedia et sont issus de Wikimedia Commons. Ces images sont dans le domaine public.', 'Source et conditions d’utilisation'],
  it: ['Risorse condivise', 'Le bandiere del selettore della lingua provengono da Flagpedia e si basano su materiali di Wikimedia Commons. Le immagini sono di pubblico dominio.', 'Fonte e condizioni d’uso'],
  uk: ['Спільні ресурси', 'Зображення прапорів у меню вибору мови взято з Flagpedia. Вони створені на основі матеріалів Wikimedia Commons і перебувають у суспільному надбанні.', 'Джерело й умови використання'],
  ar: ['الموارد المشتركة', 'صور الأعلام في قائمة اختيار اللغة مأخوذة من Flagpedia وتستند إلى مواد من ويكيميديا كومنز. هذه الصور متاحة ضمن الملكية العامة.', 'المصدر وشروط الاستخدام'],
  hi: ['साझा संसाधन', 'भाषा चुनने की सूची में दिखने वाले झंडे Flagpedia से लिए गए हैं और Wikimedia Commons की सामग्री पर आधारित हैं। ये चित्र सार्वजनिक डोमेन में हैं।', 'स्रोत और उपयोग की शर्तें'],
  'zh-Hans': ['共享资源', '语言选择器中的旗帜图片来自 Flagpedia，以维基共享资源中的素材为基础。这些图片属于公有领域。', '来源及使用条款'],
};

const avatarCopy = {
  pl: ['Wbudowane awatary graczy', 'Licencja MIT'],
  en: ['Built-in player avatars', 'MIT License'],
  de: ['Mitgelieferte Spieleravatare', 'MIT-Lizenz'],
  es: ['Avatares de jugador incluidos', 'Licencia MIT'],
  fr: ['Avatars de joueur intégrés', 'Licence MIT'],
  it: ['Avatar dei giocatori inclusi', 'Licenza MIT'],
  uk: ['Вбудовані аватари гравців', 'Ліцензія MIT'],
  ar: ['الصور الرمزية المضمّنة للاعبين', 'ترخيص MIT'],
  hi: ['खिलाड़ियों के लिए उपलब्ध अवतार', 'MIT लाइसेंस'],
  'zh-Hans': ['内置玩家头像', 'MIT 许可证'],
};

const projectCopy = {
  pl: ['Autor projektu', 'Pomysł, rozwój i kierunek projektu.', 'Wsparcie przy tworzeniu', 'Aplikacja rozwijana z pomocą OpenAI Codex.'],
  en: ['Project author', 'Concept, development and project direction.', 'Development assistance', 'Developed with assistance from OpenAI Codex.'],
  de: ['Projektautor', 'Idee, Entwicklung und Ausrichtung des Projekts.', 'Unterstützung bei der Entwicklung', 'Die Anwendung wird mit Unterstützung von OpenAI Codex entwickelt.'],
  es: ['Autor del proyecto', 'Idea, desarrollo y dirección del proyecto.', 'Apoyo al desarrollo', 'Aplicación desarrollada con ayuda de OpenAI Codex.'],
  fr: ['Auteur du projet', 'Idée, développement et orientation du projet.', 'Aide au développement', 'Application développée avec l’aide d’OpenAI Codex.'],
  it: ['Autore del progetto', 'Idea, sviluppo e direzione del progetto.', 'Supporto allo sviluppo', 'Applicazione sviluppata con l’aiuto di OpenAI Codex.'],
  uk: ['Автор проєкту', 'Ідея, розвиток і напрям проєкту.', 'Допомога у створенні', 'Застосунок розробляється за допомогою OpenAI Codex.'],
  ar: ['صاحب المشروع', 'الفكرة والتطوير وتوجيه المشروع.', 'المساعدة في التطوير', 'طُوّر التطبيق بمساعدة OpenAI Codex.'],
  hi: ['परियोजना के लेखक', 'परिकल्पना, विकास और परियोजना की दिशा।', 'विकास में सहायता', 'यह ऐप OpenAI Codex की सहायता से विकसित किया गया है।'],
  'zh-Hans': ['项目作者', '构思、开发与项目方向。', '开发协助', '本应用在 OpenAI Codex 的协助下开发。'],
};

export function creditsNotice(language) {
  const lang = Object.hasOwn(copy, language) ? language : 'pl';
  const [title, description, source] = copy[lang];
  const [avatars, avatarLicense] = avatarCopy[lang];
  return { lang, title, description, source, avatars, avatarLicense };
}

export function projectCredits(language) {
  const lang = Object.hasOwn(projectCopy, language) ? language : 'pl';
  const [authorHeading, authorDescription, supportHeading, supportDescription] = projectCopy[lang];
  return { lang, authorHeading, authorDescription, supportHeading, supportDescription };
}

if (typeof document !== 'undefined') {
  const root = document.documentElement;
  const localize = render => {
    new MutationObserver(render).observe(root, { attributes: true, attributeFilter: ['lang'] });
    render();
  };
  const project = document.querySelector('[data-gc-project-credits]');
  if (project) {
    const fields = project.querySelectorAll('[data-gc-project-credits-copy]');
    localize(() => {
      const copy = projectCredits(root.lang);
      project.lang = copy.lang;
      for (const field of fields) field.textContent = copy[field.dataset.gcProjectCreditsCopy];
    });
  }
  const section = document.querySelector('[data-gc-credits-notices]');
  if (section) {
    const heading = section.querySelector('h2');
    const source = section.querySelector(`a[href="${flagSource}"]`);
    const description = source?.parentElement.previousElementSibling;
    const avatars = section.querySelector('[data-gc-credits-avatars] span');
    const license = section.querySelector('[data-gc-credits-avatar-license]');
    localize(() => {
      const notice = creditsNotice(root.lang);
      section.lang = notice.lang;
      heading.textContent = notice.title;
      if (source && description) {
        description.textContent = notice.description;
        source.textContent = notice.source;
      }
      if (avatars && license) {
        avatars.textContent = notice.avatars;
        license.textContent = notice.avatarLicense;
      }
    });
  }
}
