// vite.config.ts
import path5 from "node:path";
import { reactRouter } from "file:///Users/jacklu/Documents/trukiq/trukiq/node_modules/@react-router/dev/dist/vite.js";
import { reactRouterHonoServer } from "file:///Users/jacklu/Documents/trukiq/trukiq/node_modules/react-router-hono-server/dist/dev.js";
import { defineConfig } from "file:///Users/jacklu/Documents/trukiq/trukiq/node_modules/vite/dist/node/index.js";
import babel2 from "file:///Users/jacklu/Documents/trukiq/trukiq/node_modules/vite-plugin-babel/dist/index.mjs";
import tsconfigPaths from "file:///Users/jacklu/Documents/trukiq/trukiq/node_modules/vite-tsconfig-paths/dist/index.js";

// plugins/addRenderIds.ts
import * as babel from "file:///Users/jacklu/Documents/trukiq/trukiq/node_modules/@babel/core/lib/index.js";
import { createHash } from "node:crypto";
function genId(file, loc) {
  return `render-${createHash("sha1").update(`${file}:${loc.line}:${loc.col}`).digest("hex").slice(0, 8)}`;
}
var idToJsx = { current: {} };
var getRenderIdVisitor = ({ filename }) => (api) => {
  const { types: t } = api;
  return {
    visitor: {
      JSXElement(path6) {
        const opening = path6.node.openingElement;
        if (!t.isJSXIdentifier(opening.name)) return;
        const tagName = opening.name.name;
        if (tagName !== tagName.toLowerCase()) return;
        if ([
          "html",
          "head",
          "body",
          "title",
          "meta",
          "link",
          "script",
          "style",
          "noscript",
          "base",
          "template",
          "iframe",
          "svg",
          "math",
          "slot",
          "picture",
          "source",
          "canvas",
          "video",
          "audio",
          "object",
          "embed",
          "param",
          "track"
        ].includes(tagName))
          return;
        const hasRenderId = opening.attributes.some(
          (attr) => t.isJSXAttribute(attr) && t.isJSXIdentifier(attr.name) && attr.name.name === "renderId"
        );
        if (hasRenderId) return;
        const start = path6.node.loc?.start ?? {
          line: Math.floor(Math.random() * 1e3),
          column: Math.floor(Math.random() * 100)
        };
        const renderId = genId(filename, {
          line: start.line,
          col: start.column
        });
        const program = path6.findParent((p) => p.isProgram());
        if (!program) {
          console.warn(
            `No program found for ${filename} so unable to add CreatePolymorphicComponent import`
          );
          return;
        }
        idToJsx.current[renderId] = { code: path6.getSource() };
        const body = program.get("body");
        const alreadyImported = Array.isArray(body) && body.some(
          (p) => t.isImportDeclaration(p.node) && p.node.source.value === "@/__create/PolymorphicComponent"
        );
        if (!alreadyImported) {
          const importDecl = t.importDeclaration(
            [t.importDefaultSpecifier(t.identifier("CreatePolymorphicComponent"))],
            t.stringLiteral("@/__create/PolymorphicComponent")
          );
          const firstImport = Array.isArray(body) ? body.findIndex((p) => p.isImportDeclaration()) : -1;
          if (firstImport === -1) {
            program.unshiftContainer("body", importDecl);
          } else {
            body[firstImport].insertBefore(importDecl);
          }
        }
        const newAttributes = [
          ...opening.attributes,
          t.jsxAttribute(t.jsxIdentifier("renderId"), t.stringLiteral(renderId)),
          t.jsxAttribute(t.jsxIdentifier("as"), t.stringLiteral(tagName))
        ];
        const newOpening = t.jsxOpeningElement(
          t.jsxIdentifier("CreatePolymorphicComponent"),
          newAttributes,
          opening.selfClosing
        );
        const newClosing = opening.selfClosing ? null : t.jsxClosingElement(t.jsxIdentifier("CreatePolymorphicComponent"));
        const wrapped = t.jsxElement(
          newOpening,
          newClosing,
          path6.node.children,
          opening.selfClosing
        );
        path6.replaceWith(wrapped);
      }
    }
  };
};
function addRenderIds() {
  return {
    name: "add-render-ids",
    enforce: "pre",
    async transform(code, id) {
      if (!/\.([cm]?[jt]sx)(\?noLayout)?$/.test(id)) {
        return null;
      }
      if (!id.includes("apps/web/src/")) {
        return null;
      }
      const result = await babel.transformAsync(code, {
        filename: id,
        sourceMaps: true,
        babelrc: false,
        configFile: false,
        presets: [["@babel/preset-react", { runtime: "automatic" }], "@babel/preset-typescript"],
        plugins: [getRenderIdVisitor({ filename: id })]
      });
      if (!result) return null;
      return { code: result.code ?? code, map: result.map };
    },
    api: {
      getRenderIdMap() {
        return idToJsx.current;
      }
    }
  };
}

// plugins/aliases.ts
import path from "node:path";
import { existsSync } from "node:fs";
var __vite_injected_original_dirname = "/Users/jacklu/Documents/trukiq/trukiq/apps/web/plugins";
function aliases() {
  return {
    enforce: "pre",
    // run as early as possible
    name: "api-aware-alias",
    resolveId(source, importer) {
      if (!source.startsWith("@/")) return;
      const sourcePath = source.slice("@/".length);
      const extensions = [".ts", ".js", ".tsx", ".jsx"];
      for (const ext of extensions) {
        const filePath = path.resolve(__vite_injected_original_dirname, "../", "src", `./${sourcePath}${ext}`);
        if (existsSync(filePath)) {
          return filePath;
        }
      }
      return;
    }
  };
}

// plugins/console-to-parent.ts
function consoleToParent() {
  const virtId = "\0virtual:console-to-parent";
  return {
    name: "vite-console-to-parent",
    apply: "serve",
    resolveId(id) {
      if (id === virtId) return id;
    },
    load(id) {
      if (id !== virtId) return;
      return `
(function () {
  if (typeof window === 'undefined') return;
  if (!window || window.parent === window) return;

  const allow = '*';
  const allowed = (origin) =>
    allow === '*' ||
    (Array.isArray(allow) ? allow.includes(origin) : allow === origin);

  function safeStringify(value) {
    return JSON.stringify(value, (_k, v) => {
      if (v instanceof Date) return { __t: 'Date', v: v.toISOString() };
      if (v instanceof Error)
        return { __t: 'Error', v: { name: v.name, message: v.message, stack: v.stack } };
      return v;
    });
  }

  function format(args) {
    if (!args.length) return '';
    const first = args[0];
    if (typeof first !== 'string') {
      return args.map(String).join(' ');
    }
    let index = 1;
    const out = first.replace(/%[sdifjoOc%]/g, (m) => {
      if (m === '%%') return '%';
      if (m === '%c') { index++; return ''; } // swallow CSS styles
      if (index >= args.length) return m;
      const val = args[index++];
      switch (m) {
        case '%s': return String(val);
        case '%d':
        case '%i': return parseInt(val, 10);
        case '%f': return parseFloat(val);
        case '%j': try { return JSON.stringify(val); } catch { return '[Circular]'; }
        case '%o':
        case '%O': try { return String(val); } catch { return '[Object]'; }
        default: return m;
      }
    });
    const rest = args.slice(index).map(String).join(' ');
    return rest ? out + ' ' + rest : out;
  }

  ['log', 'info', 'warn', 'error', 'debug', 'table', 'trace'].forEach((level) => {
    const original = console[level]?.bind(console);
    console[level] = (...args) => {
      try {
        const message = {
          type: 'sandbox:web:console-write',
          __viteConsole: true,
          level,
          text: format(args),
          args: args.map(safeStringify),
        };
        window.parent.postMessage(message, '*');
      } catch (_) {}
      original?.(...args);
    };
  });
})();
      `;
    },
    transform(code, id) {
      if (id.includes("node_modules")) return;
      if (!id.includes("/apps/web/src/")) return;
      if (!/\.(js|ts|jsx|tsx)$/.test(id)) return;
      return {
        code: `import '${virtId}';
${code}`,
        map: null
      };
    }
  };
}

// plugins/layouts.ts
import fs from "node:fs";
import path2 from "node:path";
import { normalizePath } from "file:///Users/jacklu/Documents/trukiq/trukiq/node_modules/vite/dist/node/index.js";
var __vite_injected_original_dirname2 = "/Users/jacklu/Documents/trukiq/trukiq/apps/web/plugins";
var DEFAULT_PAGE_PATTERN = /\/page\.(jsx?)$/;
var DEFAULT_LAYOUT_FILES = ["layout.jsx"];
var DEFAULT_PARAM_PATTERN = /\[(\.{3})?([^\]]+)\]/g;
var NO_LAYOUT_QUERY = "?noLayout.jsx";
function layoutWrapperPlugin(userOpts = {}) {
  const opts = {
    pagePattern: userOpts.pagePattern ?? DEFAULT_PAGE_PATTERN,
    layoutFiles: userOpts.layoutFiles ?? DEFAULT_LAYOUT_FILES,
    srcRoots: userOpts.srcRoots ?? [path2.join(__vite_injected_original_dirname2, "../src")]
  };
  let root = "";
  return {
    name: "vite-react-hierarchical-layouts",
    enforce: "pre",
    configResolved(c) {
      root = normalizePath(c.root);
    },
    /* ——— turn any   src/foo/bar/page.tsx   into a wrapper ——— */
    async transform(code, id) {
      if (opts.pagePattern.test(id) && !id.includes(NO_LAYOUT_QUERY)) {
        return buildWrapper.call(this, id);
      }
      return null;
    }
  };
  function collectLayouts(pagePath, o) {
    const layouts = [];
    let dir = path2.dirname(pagePath);
    const stopDirs = o.srcRoots.map((r) => path2.resolve(r));
    while (true) {
      for (const name of o.layoutFiles) {
        const candidate = path2.join(dir, name);
        if (fs.existsSync(candidate) && fs.statSync(candidate).isFile()) {
          const hasExport = fs.readFileSync(candidate, "utf-8").includes("export");
          layouts.unshift({ absFile: candidate, hasExport });
        }
      }
      if (stopDirs.includes(dir)) break;
      const parent = path2.dirname(dir);
      if (parent === dir) break;
      dir = parent;
    }
    return layouts;
  }
  function extractRouteParams(pagePath, paramPattern) {
    const relativePath = normalizePath(pagePath);
    const params = [];
    const matches = relativePath.matchAll(new RegExp(paramPattern));
    for (const match of matches) {
      if (match[2]) {
        params.push(match[2]);
      }
    }
    return params;
  }
  function buildWrapper(pagePath) {
    const layouts = collectLayouts(pagePath, opts);
    for (const layout of layouts) {
      this.addWatchFile(layout.absFile);
    }
    const routeParams = extractRouteParams(pagePath, DEFAULT_PARAM_PATTERN);
    const hasSpreadParams = /\[\.{3}[^\]]+\]/.test(normalizePath(pagePath));
    const imports = [];
    const opening = [];
    const closing = [];
    layouts.forEach(({ absFile, hasExport }, i2) => {
      const varName = `Layout${i2}`;
      imports.push(`import ${varName} from ${JSON.stringify(absFile)};`);
      if (hasExport) {
        opening.push(`<${varName}>`);
        closing.unshift(`</${varName}>`);
      }
    });
    imports.push(`import Page from ${JSON.stringify(pagePath + NO_LAYOUT_QUERY)};`);
    if (routeParams.length > 0) {
      imports.push(
        `import { useParams${hasSpreadParams ? ", useLocation" : ""} } from 'react-router-dom';`
      );
    }
    return `
${imports.join("\n")}

export default function WrappedPage(props) {
  ${routeParams.length > 0 ? "const params = useParams();" : ""}
  ${hasSpreadParams ? "const location = useLocation();" : ""}
  return (
    ${opening.join("\n    ")}
      <Page {...props}${routeParams.length > 0 ? routeParams.map(
      (param) => pagePath.includes(`[...${param}]`) ? (
        // collect the rest of the path for spread params
        `${param}={location.pathname
                      .split('/')
                      .slice(
                        location.pathname
                          .split('/')
                          .findIndex(Boolean) + 1
                      )}`
      ) : `${param}={params.${param}}`
    ).join(" ") : ""} />
    ${closing.join("\n    ")}
  );
}
`;
  }
}

// plugins/loadFontsFromTailwindSource.ts
import "file:///Users/jacklu/Documents/trukiq/trukiq/node_modules/lodash-es/lodash.js";
import fs2 from "node:fs";
import fg from "file:///Users/jacklu/Documents/trukiq/trukiq/node_modules/fast-glob/out/index.js";
var GOOGLE_FONTS = new Map(
  [
    "ABeeZee",
    "ADLaM Display",
    "AR One Sans",
    "Abel",
    "Abhaya Libre",
    "Aboreto",
    "Abril Fatface",
    "Abyssinica SIL",
    "Aclonica",
    "Acme",
    "Actor",
    "Adamina",
    "Advent Pro",
    "Agbalumo",
    "Agdasima",
    "Aguafina Script",
    "Akatab",
    "Akaya Kanadaka",
    "Akaya Telivigala",
    "Akronim",
    "Akshar",
    "Aladin",
    "Alata",
    "Alatsi",
    "Albert Sans",
    "Aldrich",
    "Alef",
    "Alegreya",
    "Alegreya SC",
    "Alegreya Sans",
    "Alegreya Sans SC",
    "Aleo",
    "Alex Brush",
    "Alexandria",
    "Alfa Slab One",
    "Alice",
    "Alike",
    "Alike Angular",
    "Alkalami",
    "Alkatra",
    "Allan",
    "Allerta",
    "Allerta Stencil",
    "Allison",
    "Allura",
    "Almarai",
    "Almendra",
    "Almendra Display",
    "Almendra SC",
    "Alumni Sans",
    "Alumni Sans Collegiate One",
    "Alumni Sans Inline One",
    "Alumni Sans Pinstripe",
    "Amarante",
    "Amaranth",
    "Amatic SC",
    "Amethysta",
    "Amiko",
    "Amiri",
    "Amiri Quran",
    "Amita",
    "Anaheim",
    "Andada Pro",
    "Andika",
    "Anek Bangla",
    "Anek Devanagari",
    "Anek Gujarati",
    "Anek Gurmukhi",
    "Anek Kannada",
    "Anek Latin",
    "Anek Malayalam",
    "Anek Odia",
    "Anek Tamil",
    "Anek Telugu",
    "Angkor",
    "Annie Use Your Telescope",
    "Anonymous Pro",
    "Antic",
    "Antic Didone",
    "Antic Slab",
    "Anton",
    "Antonio",
    "Anuphan",
    "Anybody",
    "Aoboshi One",
    "Arapey",
    "Arbutus",
    "Arbutus Slab",
    "Architects Daughter",
    "Archivo",
    "Archivo Black",
    "Archivo Narrow",
    "Are You Serious",
    "Aref Ruqaa",
    "Aref Ruqaa Ink",
    "Arima",
    "Arimo",
    "Arizonia",
    "Armata",
    "Arsenal",
    "Artifika",
    "Arvo",
    "Arya",
    "Asap",
    "Asap Condensed",
    "Asar",
    "Asset",
    "Assistant",
    "Astloch",
    "Asul",
    "Athiti",
    "Atkinson Hyperlegible",
    "Atma",
    "Atomic Age",
    "Aubrey",
    "Audiowide",
    "Autour One",
    "Average",
    "Average Sans",
    "Averia Gruesa Libre",
    "Averia Libre",
    "Averia Sans Libre",
    "Averia Serif Libre",
    "Azeret Mono",
    "B612",
    "B612 Mono",
    "BIZ UDGothic",
    "BIZ UDMincho",
    "BIZ UDPGothic",
    "BIZ UDPMincho",
    "Babylonica",
    "Bacasime Antique",
    "Bad Script",
    "Bagel Fat One",
    "Bahiana",
    "Bahianita",
    "Bai Jamjuree",
    "Bakbak One",
    "Ballet",
    "Baloo 2",
    "Baloo Bhai 2",
    "Baloo Bhaijaan 2",
    "Baloo Bhaina 2",
    "Baloo Chettan 2",
    "Baloo Da 2",
    "Baloo Paaji 2",
    "Baloo Tamma 2",
    "Baloo Tammudu 2",
    "Baloo Thambi 2",
    "Balsamiq Sans",
    "Balthazar",
    "Bangers",
    "Barlow",
    "Barlow Condensed",
    "Barlow Semi Condensed",
    "Barriecito",
    "Barrio",
    "Basic",
    "Baskervville",
    "Battambang",
    "Baumans",
    "Bayon",
    "Be Vietnam Pro",
    "Beau Rivage",
    "Bebas Neue",
    "Belanosima",
    "Belgrano",
    "Bellefair",
    "Belleza",
    "Bellota",
    "Bellota Text",
    "BenchNine",
    "Benne",
    "Bentham",
    "Berkshire Swash",
    "Besley",
    "Beth Ellen",
    "Bevan",
    "BhuTuka Expanded One",
    "Big Shoulders Display",
    "Big Shoulders Inline Display",
    "Big Shoulders Inline Text",
    "Big Shoulders Stencil Display",
    "Big Shoulders Stencil Text",
    "Big Shoulders Text",
    "Bigelow Rules",
    "Bigshot One",
    "Bilbo",
    "Bilbo Swash Caps",
    "BioRhyme",
    "BioRhyme Expanded",
    "Birthstone",
    "Birthstone Bounce",
    "Biryani",
    "Bitter",
    "Black And White Picture",
    "Black Han Sans",
    "Black Ops One",
    "Blaka",
    "Blaka Hollow",
    "Blaka Ink",
    "Blinker",
    "Bodoni Moda",
    "Bokor",
    "Bona Nova",
    "Bonbon",
    "Bonheur Royale",
    "Boogaloo",
    "Borel",
    "Bowlby One",
    "Bowlby One SC",
    "Braah One",
    "Brawler",
    "Bree Serif",
    "Bricolage Grotesque",
    "Bruno Ace",
    "Bruno Ace SC",
    "Brygada 1918",
    "Bubblegum Sans",
    "Bubbler One",
    "Buda",
    "Buenard",
    "Bungee",
    "Bungee Hairline",
    "Bungee Inline",
    "Bungee Outline",
    "Bungee Shade",
    "Bungee Spice",
    "Butcherman",
    "Butterfly Kids",
    "Cabin",
    "Cabin Condensed",
    "Cabin Sketch",
    "Caesar Dressing",
    "Cagliostro",
    "Cairo",
    "Cairo Play",
    "Caladea",
    "Calistoga",
    "Calligraffitti",
    "Cambay",
    "Cambo",
    "Candal",
    "Cantarell",
    "Cantata One",
    "Cantora One",
    "Caprasimo",
    "Capriola",
    "Caramel",
    "Carattere",
    "Cardo",
    "Carlito",
    "Carme",
    "Carrois Gothic",
    "Carrois Gothic SC",
    "Carter One",
    "Castoro",
    "Castoro Titling",
    "Catamaran",
    "Caudex",
    "Caveat",
    "Caveat Brush",
    "Cedarville Cursive",
    "Ceviche One",
    "Chakra Petch",
    "Changa",
    "Changa One",
    "Chango",
    "Charis SIL",
    "Charm",
    "Charmonman",
    "Chathura",
    "Chau Philomene One",
    "Chela One",
    "Chelsea Market",
    "Chenla",
    "Cherish",
    "Cherry Bomb One",
    "Cherry Cream Soda",
    "Cherry Swash",
    "Chewy",
    "Chicle",
    "Chilanka",
    "Chivo",
    "Chivo Mono",
    "Chokokutai",
    "Chonburi",
    "Cinzel",
    "Cinzel Decorative",
    "Clicker Script",
    "Climate Crisis",
    "Coda",
    "Codystar",
    "Coiny",
    "Combo",
    "Comfortaa",
    "Comforter",
    "Comforter Brush",
    "Comic Neue",
    "Coming Soon",
    "Comme",
    "Commissioner",
    "Concert One",
    "Condiment",
    "Content",
    "Contrail One",
    "Convergence",
    "Cookie",
    "Copse",
    "Corben",
    "Corinthia",
    "Cormorant",
    "Cormorant Garamond",
    "Cormorant Infant",
    "Cormorant SC",
    "Cormorant Unicase",
    "Cormorant Upright",
    "Courgette",
    "Courier Prime",
    "Cousine",
    "Coustard",
    "Covered By Your Grace",
    "Crafty Girls",
    "Creepster",
    "Crete Round",
    "Crimson Pro",
    "Crimson Text",
    "Croissant One",
    "Crushed",
    "Cuprum",
    "Cute Font",
    "Cutive",
    "Cutive Mono",
    "DM Mono",
    "DM Sans",
    "DM Serif Display",
    "DM Serif Text",
    "Dai Banna SIL",
    "Damion",
    "Dancing Script",
    "Dangrek",
    "Darker Grotesque",
    "Darumadrop One",
    "David Libre",
    "Dawning of a New Day",
    "Days One",
    "Dekko",
    "Dela Gothic One",
    "Delicious Handrawn",
    "Delius",
    "Delius Swash Caps",
    "Delius Unicase",
    "Della Respira",
    "Denk One",
    "Devonshire",
    "Dhurjati",
    "Didact Gothic",
    "Diphylleia",
    "Diplomata",
    "Diplomata SC",
    "Do Hyeon",
    "Dokdo",
    "Domine",
    "Donegal One",
    "Dongle",
    "Doppio One",
    "Dorsa",
    "Dosis",
    "DotGothic16",
    "Dr Sugiyama",
    "Duru Sans",
    "DynaPuff",
    "Dynalight",
    "EB Garamond",
    "Eagle Lake",
    "East Sea Dokdo",
    "Eater",
    "Economica",
    "Eczar",
    "Edu NSW ACT Foundation",
    "Edu QLD Beginner",
    "Edu SA Beginner",
    "Edu TAS Beginner",
    "Edu VIC WA NT Beginner",
    "El Messiri",
    "Electrolize",
    "Elsie",
    "Elsie Swash Caps",
    "Emblema One",
    "Emilys Candy",
    "Encode Sans",
    "Encode Sans Condensed",
    "Encode Sans Expanded",
    "Encode Sans SC",
    "Encode Sans Semi Condensed",
    "Encode Sans Semi Expanded",
    "Engagement",
    "Englebert",
    "Enriqueta",
    "Ephesis",
    "Epilogue",
    "Erica One",
    "Esteban",
    "Estonia",
    "Euphoria Script",
    "Ewert",
    "Exo",
    "Exo 2",
    "Expletus Sans",
    "Explora",
    "Fahkwang",
    "Familjen Grotesk",
    "Fanwood Text",
    "Farro",
    "Farsan",
    "Fascinate",
    "Fascinate Inline",
    "Faster One",
    "Fasthand",
    "Fauna One",
    "Faustina",
    "Federant",
    "Federo",
    "Felipa",
    "Fenix",
    "Festive",
    "Figtree",
    "Finger Paint",
    "Finlandica",
    "Fira Code",
    "Fira Mono",
    "Fira Sans",
    "Fira Sans Condensed",
    "Fira Sans Extra Condensed",
    "Fjalla One",
    "Fjord One",
    "Flamenco",
    "Flavors",
    "Fleur De Leah",
    "Flow Block",
    "Flow Circular",
    "Flow Rounded",
    "Foldit",
    "Fondamento",
    "Fontdiner Swanky",
    "Forum",
    "Fragment Mono",
    "Francois One",
    "Frank Ruhl Libre",
    "Fraunces",
    "Freckle Face",
    "Fredericka the Great",
    "Fredoka",
    "Freehand",
    "Fresca",
    "Frijole",
    "Fruktur",
    "Fugaz One",
    "Fuggles",
    "Fuzzy Bubbles",
    "GFS Didot",
    "GFS Neohellenic",
    "Gabarito",
    "Gabriela",
    "Gaegu",
    "Gafata",
    "Gajraj One",
    "Galada",
    "Galdeano",
    "Galindo",
    "Gamja Flower",
    "Gantari",
    "Gasoek One",
    "Gayathri",
    "Gelasio",
    "Gemunu Libre",
    "Genos",
    "Gentium Book Plus",
    "Gentium Plus",
    "Geo",
    "Geologica",
    "Georama",
    "Geostar",
    "Geostar Fill",
    "Germania One",
    "Gideon Roman",
    "Gidugu",
    "Gilda Display",
    "Girassol",
    "Give You Glory",
    "Glass Antiqua",
    "Glegoo",
    "Gloock",
    "Gloria Hallelujah",
    "Glory",
    "Gluten",
    "Goblin One",
    "Gochi Hand",
    "Goldman",
    "Golos Text",
    "Gorditas",
    "Gothic A1",
    "Gotu",
    "Goudy Bookletter 1911",
    "Gowun Batang",
    "Gowun Dodum",
    "Graduate",
    "Grand Hotel",
    "Grandiflora One",
    "Grandstander",
    "Grape Nuts",
    "Gravitas One",
    "Great Vibes",
    "Grechen Fuemen",
    "Grenze",
    "Grenze Gotisch",
    "Grey Qo",
    "Griffy",
    "Gruppo",
    "Gudea",
    "Gugi",
    "Gulzar",
    "Gupter",
    "Gurajada",
    "Gwendolyn",
    "Habibi",
    "Hachi Maru Pop",
    "Hahmlet",
    "Halant",
    "Hammersmith One",
    "Hanalei",
    "Hanalei Fill",
    "Handjet",
    "Handlee",
    "Hanken Grotesk",
    "Hanuman",
    "Happy Monkey",
    "Harmattan",
    "Headland One",
    "Heebo",
    "Henny Penny",
    "Hepta Slab",
    "Herr Von Muellerhoff",
    "Hi Melody",
    "Hina Mincho",
    "Hind",
    "Hind Guntur",
    "Hind Madurai",
    "Hind Siliguri",
    "Hind Vadodara",
    "Holtwood One SC",
    "Homemade Apple",
    "Homenaje",
    "Hubballi",
    "Hurricane",
    "IBM Plex Mono",
    "IBM Plex Sans",
    "IBM Plex Sans Arabic",
    "IBM Plex Sans Condensed",
    "IBM Plex Sans Devanagari",
    "IBM Plex Sans Hebrew",
    "IBM Plex Sans JP",
    "IBM Plex Sans KR",
    "IBM Plex Sans Thai",
    "IBM Plex Sans Thai Looped",
    "IBM Plex Serif",
    "IM Fell DW Pica",
    "IM Fell DW Pica SC",
    "IM Fell Double Pica",
    "IM Fell Double Pica SC",
    "IM Fell English",
    "IM Fell English SC",
    "IM Fell French Canon",
    "IM Fell French Canon SC",
    "IM Fell Great Primer",
    "IM Fell Great Primer SC",
    "Ibarra Real Nova",
    "Iceberg",
    "Iceland",
    "Imbue",
    "Imperial Script",
    "Imprima",
    "Inclusive Sans",
    "Inconsolata",
    "Inder",
    "Indie Flower",
    "Ingrid Darling",
    "Inika",
    "Inknut Antiqua",
    "Inria Sans",
    "Inria Serif",
    "Inspiration",
    "Instrument Sans",
    "Instrument Serif",
    "Inter",
    "Inter Tight",
    "Irish Grover",
    "Island Moments",
    "Istok Web",
    "Italiana",
    "Italianno",
    "Itim",
    "Jacques Francois",
    "Jacques Francois Shadow",
    "Jaldi",
    "JetBrains Mono",
    "Jim Nightshade",
    "Joan",
    "Jockey One",
    "Jolly Lodger",
    "Jomhuria",
    "Jomolhari",
    "Josefin Sans",
    "Josefin Slab",
    "Jost",
    "Joti One",
    "Jua",
    "Judson",
    "Julee",
    "Julius Sans One",
    "Junge",
    "Jura",
    "Just Another Hand",
    "Just Me Again Down Here",
    "K2D",
    "Kablammo",
    "Kadwa",
    "Kaisei Decol",
    "Kaisei HarunoUmi",
    "Kaisei Opti",
    "Kaisei Tokumin",
    "Kalam",
    "Kameron",
    "Kanit",
    "Kantumruy Pro",
    "Karantina",
    "Karla",
    "Karma",
    "Katibeh",
    "Kaushan Script",
    "Kavivanar",
    "Kavoon",
    "Kay Pho Du",
    "Kdam Thmor Pro",
    "Keania One",
    "Kelly Slab",
    "Kenia",
    "Khand",
    "Khmer",
    "Khula",
    "Kings",
    "Kirang Haerang",
    "Kite One",
    "Kiwi Maru",
    "Klee One",
    "Knewave",
    "KoHo",
    "Kodchasan",
    "Koh Santepheap",
    "Kolker Brush",
    "Konkhmer Sleokchher",
    "Kosugi",
    "Kosugi Maru",
    "Kotta One",
    "Koulen",
    "Kranky",
    "Kreon",
    "Kristi",
    "Krona One",
    "Krub",
    "Kufam",
    "Kulim Park",
    "Kumar One",
    "Kumar One Outline",
    "Kumbh Sans",
    "Kurale",
    "La Belle Aurore",
    "Labrada",
    "Lacquer",
    "Laila",
    "Lakki Reddy",
    "Lalezar",
    "Lancelot",
    "Langar",
    "Lateef",
    "Lato",
    "Lavishly Yours",
    "League Gothic",
    "League Script",
    "League Spartan",
    "Leckerli One",
    "Ledger",
    "Lekton",
    "Lemon",
    "Lemonada",
    "Lexend",
    "Lexend Deca",
    "Lexend Exa",
    "Lexend Giga",
    "Lexend Mega",
    "Lexend Peta",
    "Lexend Tera",
    "Lexend Zetta",
    "Libre Barcode 128",
    "Libre Barcode 128 Text",
    "Libre Barcode 39",
    "Libre Barcode 39 Extended",
    "Libre Barcode 39 Extended Text",
    "Libre Barcode 39 Text",
    "Libre Barcode EAN13 Text",
    "Libre Baskerville",
    "Libre Bodoni",
    "Libre Caslon Display",
    "Libre Caslon Text",
    "Libre Franklin",
    "Licorice",
    "Life Savers",
    "Lilita One",
    "Lily Script One",
    "Limelight",
    "Linden Hill",
    "Linefont",
    "Lisu Bosa",
    "Literata",
    "Liu Jian Mao Cao",
    "Livvic",
    "Lobster",
    "Lobster Two",
    "Londrina Outline",
    "Londrina Shadow",
    "Londrina Sketch",
    "Londrina Solid",
    "Long Cang",
    "Lora",
    "Love Light",
    "Love Ya Like A Sister",
    "Loved by the King",
    "Lovers Quarrel",
    "Luckiest Guy",
    "Lugrasimo",
    "Lumanosimo",
    "Lunasima",
    "Lusitana",
    "Lustria",
    "Luxurious Roman",
    "Luxurious Script",
    "M PLUS 1",
    "M PLUS 1 Code",
    "M PLUS 1p",
    "M PLUS 2",
    "M PLUS Code Latin",
    "M PLUS Rounded 1c",
    "Ma Shan Zheng",
    "Macondo",
    "Macondo Swash Caps",
    "Mada",
    "Magra",
    "Maiden Orange",
    "Maitree",
    "Major Mono Display",
    "Mako",
    "Mali",
    "Mallanna",
    "Mandali",
    "Manjari",
    "Manrope",
    "Mansalva",
    "Manuale",
    "Marcellus",
    "Marcellus SC",
    "Marck Script",
    "Margarine",
    "Marhey",
    "Markazi Text",
    "Marko One",
    "Marmelad",
    "Martel",
    "Martel Sans",
    "Martian Mono",
    "Marvel",
    "Mate",
    "Mate SC",
    "Maven Pro",
    "McLaren",
    "Mea Culpa",
    "Meddon",
    "MedievalSharp",
    "Medula One",
    "Meera Inimai",
    "Megrim",
    "Meie Script",
    "Meow Script",
    "Merienda",
    "Merriweather",
    "Merriweather Sans",
    "Metal",
    "Metal Mania",
    "Metamorphous",
    "Metrophobic",
    "Michroma",
    "Milonga",
    "Miltonian",
    "Miltonian Tattoo",
    "Mina",
    "Mingzat",
    "Miniver",
    "Miriam Libre",
    "Mirza",
    "Miss Fajardose",
    "Mitr",
    "Mochiy Pop One",
    "Mochiy Pop P One",
    "Modak",
    "Modern Antiqua",
    "Mogra",
    "Mohave",
    "Moirai One",
    "Molengo",
    "Molle",
    "Monda",
    "Monofett",
    "Monomaniac One",
    "Monoton",
    "Monsieur La Doulaise",
    "Montaga",
    "Montagu Slab",
    "MonteCarlo",
    "Montez",
    "Montserrat",
    "Montserrat Alternates",
    "Montserrat Subrayada",
    "Moo Lah Lah",
    "Mooli",
    "Moon Dance",
    "Moul",
    "Moulpali",
    "Mountains of Christmas",
    "Mouse Memoirs",
    "Mr Bedfort",
    "Mr Dafoe",
    "Mr De Haviland",
    "Mrs Saint Delafield",
    "Mrs Sheppards",
    "Ms Madi",
    "Mukta",
    "Mukta Mahee",
    "Mukta Malar",
    "Mukta Vaani",
    "Mulish",
    "Murecho",
    "MuseoModerno",
    "My Soul",
    "Mynerve",
    "Mystery Quest",
    "NTR",
    "Nabla",
    "Nanum Brush Script",
    "Nanum Gothic",
    "Nanum Gothic Coding",
    "Nanum Myeongjo",
    "Nanum Pen Script",
    "Narnoor",
    "Neonderthaw",
    "Nerko One",
    "Neucha",
    "Neuton",
    "New Rocker",
    "New Tegomin",
    "News Cycle",
    "Newsreader",
    "Niconne",
    "Niramit",
    "Nixie One",
    "Nobile",
    "Nokora",
    "Norican",
    "Nosifer",
    "Notable",
    "Nothing You Could Do",
    "Noticia Text",
    "Noto Color Emoji",
    "Noto Emoji",
    "Noto Kufi Arabic",
    "Noto Music",
    "Noto Naskh Arabic",
    "Noto Nastaliq Urdu",
    "Noto Rashi Hebrew",
    "Noto Sans",
    "Noto Sans Adlam",
    "Noto Sans Adlam Unjoined",
    "Noto Sans Anatolian Hieroglyphs",
    "Noto Sans Arabic",
    "Noto Sans Armenian",
    "Noto Sans Avestan",
    "Noto Sans Balinese",
    "Noto Sans Bamum",
    "Noto Sans Bassa Vah",
    "Noto Sans Batak",
    "Noto Sans Bengali",
    "Noto Sans Bhaiksuki",
    "Noto Sans Brahmi",
    "Noto Sans Buginese",
    "Noto Sans Buhid",
    "Noto Sans Canadian Aboriginal",
    "Noto Sans Carian",
    "Noto Sans Caucasian Albanian",
    "Noto Sans Chakma",
    "Noto Sans Cham",
    "Noto Sans Cherokee",
    "Noto Sans Chorasmian",
    "Noto Sans Coptic",
    "Noto Sans Cuneiform",
    "Noto Sans Cypriot",
    "Noto Sans Cypro Minoan",
    "Noto Sans Deseret",
    "Noto Sans Devanagari",
    "Noto Sans Display",
    "Noto Sans Duployan",
    "Noto Sans Egyptian Hieroglyphs",
    "Noto Sans Elbasan",
    "Noto Sans Elymaic",
    "Noto Sans Ethiopic",
    "Noto Sans Georgian",
    "Noto Sans Glagolitic",
    "Noto Sans Gothic",
    "Noto Sans Grantha",
    "Noto Sans Gujarati",
    "Noto Sans Gunjala Gondi",
    "Noto Sans Gurmukhi",
    "Noto Sans HK",
    "Noto Sans Hanifi Rohingya",
    "Noto Sans Hanunoo",
    "Noto Sans Hatran",
    "Noto Sans Hebrew",
    "Noto Sans Imperial Aramaic",
    "Noto Sans Indic Siyaq Numbers",
    "Noto Sans Inscriptional Pahlavi",
    "Noto Sans Inscriptional Parthian",
    "Noto Sans JP",
    "Noto Sans Javanese",
    "Noto Sans KR",
    "Noto Sans Kaithi",
    "Noto Sans Kannada",
    "Noto Sans Kawi",
    "Noto Sans Kayah Li",
    "Noto Sans Kharoshthi",
    "Noto Sans Khmer",
    "Noto Sans Khojki",
    "Noto Sans Khudawadi",
    "Noto Sans Lao",
    "Noto Sans Lao Looped",
    "Noto Sans Lepcha",
    "Noto Sans Limbu",
    "Noto Sans Linear A",
    "Noto Sans Linear B",
    "Noto Sans Lisu",
    "Noto Sans Lycian",
    "Noto Sans Lydian",
    "Noto Sans Mahajani",
    "Noto Sans Malayalam",
    "Noto Sans Mandaic",
    "Noto Sans Manichaean",
    "Noto Sans Marchen",
    "Noto Sans Masaram Gondi",
    "Noto Sans Math",
    "Noto Sans Mayan Numerals",
    "Noto Sans Medefaidrin",
    "Noto Sans Meetei Mayek",
    "Noto Sans Mende Kikakui",
    "Noto Sans Meroitic",
    "Noto Sans Miao",
    "Noto Sans Modi",
    "Noto Sans Mongolian",
    "Noto Sans Mono",
    "Noto Sans Mro",
    "Noto Sans Multani",
    "Noto Sans Myanmar",
    "Noto Sans NKo",
    "Noto Sans NKo Unjoined",
    "Noto Sans Nabataean",
    "Noto Sans Nag Mundari",
    "Noto Sans Nandinagari",
    "Noto Sans New Tai Lue",
    "Noto Sans Newa",
    "Noto Sans Nushu",
    "Noto Sans Ogham",
    "Noto Sans Ol Chiki",
    "Noto Sans Old Hungarian",
    "Noto Sans Old Italic",
    "Noto Sans Old North Arabian",
    "Noto Sans Old Permic",
    "Noto Sans Old Persian",
    "Noto Sans Old Sogdian",
    "Noto Sans Old South Arabian",
    "Noto Sans Old Turkic",
    "Noto Sans Oriya",
    "Noto Sans Osage",
    "Noto Sans Osmanya",
    "Noto Sans Pahawh Hmong",
    "Noto Sans Palmyrene",
    "Noto Sans Pau Cin Hau",
    "Noto Sans Phags Pa",
    "Noto Sans Phoenician",
    "Noto Sans Psalter Pahlavi",
    "Noto Sans Rejang",
    "Noto Sans Runic",
    "Noto Sans SC",
    "Noto Sans Samaritan",
    "Noto Sans Saurashtra",
    "Noto Sans Sharada",
    "Noto Sans Shavian",
    "Noto Sans Siddham",
    "Noto Sans SignWriting",
    "Noto Sans Sinhala",
    "Noto Sans Sogdian",
    "Noto Sans Sora Sompeng",
    "Noto Sans Soyombo",
    "Noto Sans Sundanese",
    "Noto Sans Syloti Nagri",
    "Noto Sans Symbols",
    "Noto Sans Symbols 2",
    "Noto Sans Syriac",
    "Noto Sans Syriac Eastern",
    "Noto Sans TC",
    "Noto Sans Tagalog",
    "Noto Sans Tagbanwa",
    "Noto Sans Tai Le",
    "Noto Sans Tai Tham",
    "Noto Sans Tai Viet",
    "Noto Sans Takri",
    "Noto Sans Tamil",
    "Noto Sans Tamil Supplement",
    "Noto Sans Tangsa",
    "Noto Sans Telugu",
    "Noto Sans Thaana",
    "Noto Sans Thai",
    "Noto Sans Thai Looped",
    "Noto Sans Tifinagh",
    "Noto Sans Tirhuta",
    "Noto Sans Ugaritic",
    "Noto Sans Vai",
    "Noto Sans Vithkuqi",
    "Noto Sans Wancho",
    "Noto Sans Warang Citi",
    "Noto Sans Yi",
    "Noto Sans Zanabazar Square",
    "Noto Serif",
    "Noto Serif Ahom",
    "Noto Serif Armenian",
    "Noto Serif Balinese",
    "Noto Serif Bengali",
    "Noto Serif Devanagari",
    "Noto Serif Display",
    "Noto Serif Dogra",
    "Noto Serif Ethiopic",
    "Noto Serif Georgian",
    "Noto Serif Grantha",
    "Noto Serif Gujarati",
    "Noto Serif Gurmukhi",
    "Noto Serif HK",
    "Noto Serif Hebrew",
    "Noto Serif JP",
    "Noto Serif KR",
    "Noto Serif Kannada",
    "Noto Serif Khitan Small Script",
    "Noto Serif Khmer",
    "Noto Serif Khojki",
    "Noto Serif Lao",
    "Noto Serif Makasar",
    "Noto Serif Malayalam",
    "Noto Serif Myanmar",
    "Noto Serif NP Hmong",
    "Noto Serif Old Uyghur",
    "Noto Serif Oriya",
    "Noto Serif Ottoman Siyaq",
    "Noto Serif SC",
    "Noto Serif Sinhala",
    "Noto Serif TC",
    "Noto Serif Tamil",
    "Noto Serif Tangut",
    "Noto Serif Telugu",
    "Noto Serif Thai",
    "Noto Serif Tibetan",
    "Noto Serif Toto",
    "Noto Serif Vithkuqi",
    "Noto Serif Yezidi",
    "Noto Traditional Nushu",
    "Nova Cut",
    "Nova Flat",
    "Nova Mono",
    "Nova Oval",
    "Nova Round",
    "Nova Script",
    "Nova Slim",
    "Nova Square",
    "Numans",
    "Nunito",
    "Nunito Sans",
    "Nuosu SIL",
    "Odibee Sans",
    "Odor Mean Chey",
    "Offside",
    "Oi",
    "Old Standard TT",
    "Oldenburg",
    "Ole",
    "Oleo Script",
    "Oleo Script Swash Caps",
    "Onest",
    "Oooh Baby",
    "Open Sans",
    "Oranienbaum",
    "Orbit",
    "Orbitron",
    "Oregano",
    "Orelega One",
    "Orienta",
    "Original Surfer",
    "Oswald",
    "Outfit",
    "Over the Rainbow",
    "Overlock",
    "Overlock SC",
    "Overpass",
    "Overpass Mono",
    "Ovo",
    "Oxanium",
    "Oxygen",
    "Oxygen Mono",
    "PT Mono",
    "PT Sans",
    "PT Sans Caption",
    "PT Sans Narrow",
    "PT Serif",
    "PT Serif Caption",
    "Pacifico",
    "Padauk",
    "Padyakke Expanded One",
    "Palanquin",
    "Palanquin Dark",
    "Palette Mosaic",
    "Pangolin",
    "Paprika",
    "Parisienne",
    "Passero One",
    "Passion One",
    "Passions Conflict",
    "Pathway Extreme",
    "Pathway Gothic One",
    "Patrick Hand",
    "Patrick Hand SC",
    "Pattaya",
    "Patua One",
    "Pavanam",
    "Paytone One",
    "Peddana",
    "Peralta",
    "Permanent Marker",
    "Petemoss",
    "Petit Formal Script",
    "Petrona",
    "Philosopher",
    "Phudu",
    "Piazzolla",
    "Piedra",
    "Pinyon Script",
    "Pirata One",
    "Pixelify Sans",
    "Plaster",
    "Play",
    "Playball",
    "Playfair",
    "Playfair Display",
    "Playfair Display SC",
    "Playpen Sans",
    "Plus Jakarta Sans",
    "Podkova",
    "Poiret One",
    "Poller One",
    "Poltawski Nowy",
    "Poly",
    "Pompiere",
    "Pontano Sans",
    "Poor Story",
    "Poppins",
    "Port Lligat Sans",
    "Port Lligat Slab",
    "Potta One",
    "Pragati Narrow",
    "Praise",
    "Prata",
    "Preahvihear",
    "Press Start 2P",
    "Pridi",
    "Princess Sofia",
    "Prociono",
    "Prompt",
    "Prosto One",
    "Proza Libre",
    "Public Sans",
    "Puppies Play",
    "Puritan",
    "Purple Purse",
    "Qahiri",
    "Quando",
    "Quantico",
    "Quattrocento",
    "Quattrocento Sans",
    "Questrial",
    "Quicksand",
    "Quintessential",
    "Qwigley",
    "Qwitcher Grypen",
    "REM",
    "Racing Sans One",
    "Radio Canada",
    "Radley",
    "Rajdhani",
    "Rakkas",
    "Raleway",
    "Raleway Dots",
    "Ramabhadra",
    "Ramaraja",
    "Rambla",
    "Rammetto One",
    "Rampart One",
    "Ranchers",
    "Rancho",
    "Ranga",
    "Rasa",
    "Rationale",
    "Ravi Prakash",
    "Readex Pro",
    "Recursive",
    "Red Hat Display",
    "Red Hat Mono",
    "Red Hat Text",
    "Red Rose",
    "Redacted",
    "Redacted Script",
    "Redressed",
    "Reem Kufi",
    "Reem Kufi Fun",
    "Reem Kufi Ink",
    "Reenie Beanie",
    "Reggae One",
    "Revalia",
    "Rhodium Libre",
    "Ribeye",
    "Ribeye Marrow",
    "Righteous",
    "Risque",
    "Road Rage",
    "Roboto",
    "Roboto Condensed",
    "Roboto Flex",
    "Roboto Mono",
    "Roboto Serif",
    "Roboto Slab",
    "Rochester",
    "Rock 3D",
    "Rock Salt",
    "RocknRoll One",
    "Rokkitt",
    "Romanesco",
    "Ropa Sans",
    "Rosario",
    "Rosarivo",
    "Rouge Script",
    "Rowdies",
    "Rozha One",
    "Rubik",
    "Rubik 80s Fade",
    "Rubik Beastly",
    "Rubik Bubbles",
    "Rubik Burned",
    "Rubik Dirt",
    "Rubik Distressed",
    "Rubik Gemstones",
    "Rubik Glitch",
    "Rubik Iso",
    "Rubik Marker Hatch",
    "Rubik Maze",
    "Rubik Microbe",
    "Rubik Mono One",
    "Rubik Moonrocks",
    "Rubik Pixels",
    "Rubik Puddles",
    "Rubik Spray Paint",
    "Rubik Storm",
    "Rubik Vinyl",
    "Rubik Wet Paint",
    "Ruda",
    "Rufina",
    "Ruge Boogie",
    "Ruluko",
    "Rum Raisin",
    "Ruslan Display",
    "Russo One",
    "Ruthie",
    "Ruwudu",
    "Rye",
    "STIX Two Text",
    "Sacramento",
    "Sahitya",
    "Sail",
    "Saira",
    "Saira Condensed",
    "Saira Extra Condensed",
    "Saira Semi Condensed",
    "Saira Stencil One",
    "Salsa",
    "Sanchez",
    "Sancreek",
    "Sansita",
    "Sansita Swashed",
    "Sarabun",
    "Sarala",
    "Sarina",
    "Sarpanch",
    "Sassy Frass",
    "Satisfy",
    "Sawarabi Gothic",
    "Sawarabi Mincho",
    "Scada",
    "Scheherazade New",
    "Schibsted Grotesk",
    "Schoolbell",
    "Scope One",
    "Seaweed Script",
    "Secular One",
    "Sedgwick Ave",
    "Sedgwick Ave Display",
    "Sen",
    "Send Flowers",
    "Sevillana",
    "Seymour One",
    "Shadows Into Light",
    "Shadows Into Light Two",
    "Shalimar",
    "Shantell Sans",
    "Shanti",
    "Share",
    "Share Tech",
    "Share Tech Mono",
    "Shippori Antique",
    "Shippori Antique B1",
    "Shippori Mincho",
    "Shippori Mincho B1",
    "Shizuru",
    "Shojumaru",
    "Short Stack",
    "Shrikhand",
    "Siemreap",
    "Sigmar",
    "Sigmar One",
    "Signika",
    "Signika Negative",
    "Silkscreen",
    "Simonetta",
    "Single Day",
    "Sintony",
    "Sirin Stencil",
    "Six Caps",
    "Skranji",
    "Slabo 13px",
    "Slabo 27px",
    "Slackey",
    "Slackside One",
    "Smokum",
    "Smooch",
    "Smooch Sans",
    "Smythe",
    "Sniglet",
    "Snippet",
    "Snowburst One",
    "Sofadi One",
    "Sofia",
    "Sofia Sans",
    "Sofia Sans Condensed",
    "Sofia Sans Extra Condensed",
    "Sofia Sans Semi Condensed",
    "Solitreo",
    "Solway",
    "Sometype Mono",
    "Song Myung",
    "Sono",
    "Sonsie One",
    "Sora",
    "Sorts Mill Goudy",
    "Source Code Pro",
    "Source Sans 3",
    "Source Serif 4",
    "Space Grotesk",
    "Space Mono",
    "Special Elite",
    "Spectral",
    "Spectral SC",
    "Spicy Rice",
    "Spinnaker",
    "Spirax",
    "Splash",
    "Spline Sans",
    "Spline Sans Mono",
    "Squada One",
    "Square Peg",
    "Sree Krushnadevaraya",
    "Sriracha",
    "Srisakdi",
    "Staatliches",
    "Stalemate",
    "Stalinist One",
    "Stardos Stencil",
    "Stick",
    "Stick No Bills",
    "Stint Ultra Condensed",
    "Stint Ultra Expanded",
    "Stoke",
    "Strait",
    "Style Script",
    "Stylish",
    "Sue Ellen Francisco",
    "Suez One",
    "Sulphur Point",
    "Sumana",
    "Sunflower",
    "Sunshiney",
    "Supermercado One",
    "Sura",
    "Suranna",
    "Suravaram",
    "Suwannaphum",
    "Swanky and Moo Moo",
    "Syncopate",
    "Syne",
    "Syne Mono",
    "Syne Tactile",
    "Tai Heritage Pro",
    "Tajawal",
    "Tangerine",
    "Tapestry",
    "Taprom",
    "Tauri",
    "Taviraj",
    "Teko",
    "Tektur",
    "Telex",
    "Tenali Ramakrishna",
    "Tenor Sans",
    "Text Me One",
    "Texturina",
    "Thasadith",
    "The Girl Next Door",
    "The Nautigal",
    "Tienne",
    "Tillana",
    "Tilt Neon",
    "Tilt Prism",
    "Tilt Warp",
    "Timmana",
    "Tinos",
    "Tiro Bangla",
    "Tiro Devanagari Hindi",
    "Tiro Devanagari Marathi",
    "Tiro Devanagari Sanskrit",
    "Tiro Gurmukhi",
    "Tiro Kannada",
    "Tiro Tamil",
    "Tiro Telugu",
    "Titan One",
    "Titillium Web",
    "Tomorrow",
    "Tourney",
    "Trade Winds",
    "Train One",
    "Trirong",
    "Trispace",
    "Trocchi",
    "Trochut",
    "Truculenta",
    "Trykker",
    "Tsukimi Rounded",
    "Tulpen One",
    "Turret Road",
    "Twinkle Star",
    "Ubuntu",
    "Ubuntu Condensed",
    "Ubuntu Mono",
    "Uchen",
    "Ultra",
    "Unbounded",
    "Uncial Antiqua",
    "Underdog",
    "Unica One",
    "UnifrakturCook",
    "UnifrakturMaguntia",
    "Unkempt",
    "Unlock",
    "Unna",
    "Updock",
    "Urbanist",
    "VT323",
    "Vampiro One",
    "Varela",
    "Varela Round",
    "Varta",
    "Vast Shadow",
    "Vazirmatn",
    "Vesper Libre",
    "Viaoda Libre",
    "Vibes",
    "Vibur",
    "Victor Mono",
    "Vidaloka",
    "Viga",
    "Vina Sans",
    "Voces",
    "Volkhov",
    "Vollkorn",
    "Vollkorn SC",
    "Voltaire",
    "Vujahday Script",
    "Waiting for the Sunrise",
    "Wallpoet",
    "Walter Turncoat",
    "Warnes",
    "Water Brush",
    "Waterfall",
    "Wavefont",
    "Wellfleet",
    "Wendy One",
    "Whisper",
    "WindSong",
    "Wire One",
    "Wix Madefor Display",
    "Wix Madefor Text",
    "Work Sans",
    "Xanh Mono",
    "Yaldevi",
    "Yanone Kaffeesatz",
    "Yantramanav",
    "Yatra One",
    "Yellowtail",
    "Yeon Sung",
    "Yeseva One",
    "Yesteryear",
    "Yomogi",
    "Young Serif",
    "Yrsa",
    "Ysabeau",
    "Ysabeau Infant",
    "Ysabeau Office",
    "Ysabeau SC",
    "Yuji Boku",
    "Yuji Hentaigana Akari",
    "Yuji Hentaigana Akebono",
    "Yuji Mai",
    "Yuji Syuku",
    "Yusei Magic",
    "ZCOOL KuaiLe",
    "ZCOOL QingKe HuangYou",
    "ZCOOL XiaoWei",
    "Zen Antique",
    "Zen Antique Soft",
    "Zen Dots",
    "Zen Kaku Gothic Antique",
    "Zen Kaku Gothic New",
    "Zen Kurenaido",
    "Zen Loop",
    "Zen Maru Gothic",
    "Zen Old Mincho",
    "Zen Tokyo Zoo",
    "Zeyada",
    "Zhi Mang Xing",
    "Zilla Slab",
    "Zilla Slab Highlight"
  ].map((f) => [f.replaceAll(" ", "-").toLowerCase(), f])
);
var styleString = "0,100;0,200;0,300;0,400;0,500;0,600;0,700;0,800;0,900;1,100;1,200;1,300;1,400;1,500;1,600;1,700;1,800;1,900";
var getFontURL = (font) => {
  return `https://fonts.googleapis.com/css2?${`family=${font.replaceAll(" ", "+")}:ital,wght@${styleString}`}&display=block`;
};
var fontBlacklist = /* @__PURE__ */ new Set([
  "sans",
  "serif",
  "mono",
  "thin",
  "extralight",
  "light",
  "normal",
  "medium",
  "semibold",
  "bold",
  "extrabold",
  "bolder",
  "black"
]);
var extractFonts = (code) => {
  const [fontRegex1, fontRegex2] = [/\bfont-(?:\w*)(?:-\w*)*\b/g, /\bfont\-\[(?:[^\]]+)\]/g];
  const fontsUsed = /* @__PURE__ */ new Set();
  const fontMatches = code.match(fontRegex1) ?? [];
  for (const fontClass of fontMatches) {
    if (!fontBlacklist.has(fontClass)) {
      fontsUsed.add(fontClass.replace("font-", ""));
    }
  }
  const familyMatches = code.match(fontRegex2) ?? [];
  for (const family of familyMatches) {
    const fontName = family.replaceAll("font-[", "").replaceAll("]", "").replaceAll(/['"]/g, "").replaceAll(/_/g, " ");
    if (!fontBlacklist.has(fontName)) {
      fontsUsed.add(fontName.toLowerCase().replaceAll(" ", "-"));
    }
  }
  const fonts = [...fontsUsed].map((f) => GOOGLE_FONTS.get(f) ?? null).filter((f) => f !== null);
  return fonts.sort((a, b) => a.localeCompare(b));
};
var collectedFonts = /* @__PURE__ */ new Set();
var reset = () => {
  collectedFonts.clear();
};
var collectFonts = async () => {
  const files = await fg("src/**/*.{js,ts,jsx,tsx}");
  const allFonts = await Promise.all(
    files.map(async (file) => {
      const code = await fs2.promises.readFile(file, "utf-8");
      return extractFonts(code);
    })
  );
  for (const font of allFonts.flat()) {
    collectedFonts.add(font);
  }
};
function loadFontsFromTailwindSource() {
  return [
    {
      name: "load-fonts-from-tailwind-source",
      enforce: "pre",
      async buildStart() {
        reset();
        await collectFonts();
      },
      transform(code, id) {
        if (!/\.([cm]?[jt]sx)$/.test(id)) {
          return null;
        }
        const fonts = extractFonts(code);
        for (const font of fonts) {
          collectedFonts.add(font);
        }
        return null;
      }
    },
    {
      name: "add-fonts-to-root",
      enforce: "post",
      resolveId(id) {
        if (id === "virtual:load-fonts.jsx") return id;
      },
      load(id) {
        if (id === "virtual:load-fonts.jsx") {
          const code = `
      export function LoadFonts() {
        return (
          <>
            ${[...collectedFonts].map((font) => {
            return `<link rel="stylesheet" href="${getFontURL(font)}" />`;
          }).join("\n")}
          </>
        );
      }
      export default LoadFonts;
    `;
          return code;
        }
      },
      async handleHotUpdate({ file, server, modules }) {
        const fontsBefore = new Set(collectedFonts);
        await collectFonts();
        const fontsAfter = new Set(collectedFonts);
        if (fontsBefore.size === fontsAfter.size && [...fontsBefore].every((f) => fontsAfter.has(f))) {
          return;
        }
        const virtualModuleId = "virtual:load-fonts.jsx";
        const mod = server.moduleGraph.getModuleById(virtualModuleId);
        if (!mod) {
          return;
        }
        server.reloadModule(mod);
      }
    }
  ];
}

// plugins/nextPublicProcessEnv.ts
import { loadEnv } from "file:///Users/jacklu/Documents/trukiq/trukiq/node_modules/vite/dist/node/index.js";
function nextPublicProcessEnv() {
  const publicEnv = loadEnv(
    process.env.NODE_ENV ?? "development",
    process.cwd(),
    "NEXT_PUBLIC_"
  );
  const stub = `
if (typeof window !== 'undefined') {
  const $public = ${JSON.stringify(publicEnv)};
  globalThis.process ??= {};
  // Preserve any env vars set by other libraries
  const base = globalThis.process.env ?? {};
  globalThis.process.env = new Proxy(Object.assign({}, $public, base), {
    get(t, p) { return p in t ? t[p] : undefined; },
    has() { return true; }
  });
}
`;
  return {
    name: "vite:next-public-process-env",
    enforce: "post",
    /** Inject the stub at the top of every JS/TS module compiled for the browser. */
    transform(code, id, opts) {
      if (opts?.ssr) return null;
      if (!/\.[cm]?[jt]sx?$/.test(id)) return null;
      if (code.includes("globalThis.process ??=")) return null;
      return { code: stub + code, map: null };
    }
  };
}

// plugins/restart.ts
import path3 from "node:path";
import process2 from "node:process";
import micromatch from "file:///Users/jacklu/Documents/trukiq/trukiq/node_modules/micromatch/index.js";
var i = 0;
function toArray(arr) {
  if (!arr) return [];
  if (Array.isArray(arr)) return arr;
  return [arr];
}
function restart(options = {}) {
  const { delay = 500, glob: enableGlob = true } = options;
  let root = process2.cwd();
  let reloadGlobs = [];
  let restartGlobs = [];
  let timerState = "reload";
  let timer;
  function clear() {
    clearTimeout(timer);
  }
  function schedule(fn) {
    clear();
    timer = setTimeout(fn, delay);
  }
  return {
    name: `vite-plugin-restart:${i++}`,
    apply: "serve",
    config(c) {
      if (!enableGlob) return;
      if (!c.server) c.server = {};
      if (!c.server.watch) c.server.watch = {};
    },
    configResolved(config) {
      root = config.root;
      restartGlobs = toArray(options.restart).map(
        (i2) => path3.posix.join(root, i2)
      );
      reloadGlobs = toArray(options.reload).map(
        (i2) => path3.posix.join(root, i2)
      );
    },
    configureServer(server) {
      server.watcher.add([...restartGlobs, ...reloadGlobs]);
      server.watcher.on("add", handleFileChange);
      server.watcher.on("unlink", handleFileChange);
      function handleFileChange(file) {
        if (micromatch.isMatch(file, restartGlobs)) {
          timerState = "restart";
          console.log("File changed, scheduling restart:", file);
          schedule(() => {
            server.restart();
          });
        } else if (micromatch.isMatch(file, reloadGlobs) && timerState !== "restart") {
          timerState = "reload";
          console.log("File changed, scheduling reload:", file);
          schedule(() => {
            server.ws.send({ type: "full-reload" });
            timerState = "";
          });
        }
      }
    }
  };
}

// plugins/restartEnvFileChange.ts
import path4 from "node:path";
import fs3 from "node:fs";
function restartEnvFileChange() {
  return {
    name: "watch-env-and-exit",
    config(config, env) {
      const root = config.root || process.cwd();
      const mode = env.mode || "development";
      const filesToWatch = [
        ".env",
        ".env.local",
        `.env.${mode}`,
        `.env.${mode}.local`
      ].map((f) => path4.resolve(root, f)).filter((file) => fs3.existsSync(file));
      for (const file of filesToWatch) {
        fs3.watch(file, { persistent: false }, () => {
          console.log(`[vite] Detected change in ${path4.basename(file)}. Exiting for restart...`);
          process.exit(0);
        });
      }
    }
  };
}

// vite.config.ts
var __vite_injected_original_dirname3 = "/Users/jacklu/Documents/trukiq/trukiq/apps/web";
var vite_config_default = defineConfig({
  // Keep them available via import.meta.env.NEXT_PUBLIC_*
  envPrefix: "NEXT_PUBLIC_",
  // SSR build options to support top-level await
  ssr: {
    target: "node"
  },
  build: {
    target: "esnext"
  },
  esbuild: {
    target: "esnext"
  },
  optimizeDeps: {
    // Explicitly include dependencies that need CJS to ESM conversion
    include: [
      "fast-glob",
      "lucide-react",
      "fast-deep-equal",
      "use-sync-external-store",
      "use-sync-external-store/shim",
      "use-sync-external-store/shim/with-selector"
    ],
    exclude: [
      "@hono/auth-js/react",
      "@hono/auth-js",
      "@auth/core",
      "hono/context-storage",
      "@auth/core/errors",
      "fsevents",
      "lightningcss",
      "vite",
      "esbuild"
    ]
  },
  logLevel: "info",
  plugins: [
    nextPublicProcessEnv(),
    restartEnvFileChange(),
    reactRouterHonoServer({
      serverEntryPoint: "./__create/index.ts",
      runtime: "node"
    }),
    babel2({
      include: ["src/**/*.{js,jsx,ts,tsx}"],
      // or RegExp: /src\/.*\.[tj]sx?$/
      exclude: /node_modules/,
      // skip everything else
      babelConfig: {
        babelrc: false,
        // don’t merge other Babel files
        configFile: false,
        plugins: ["styled-jsx/babel"]
      }
    }),
    restart({
      restart: [
        "src/**/page.jsx",
        "src/**/page.tsx",
        "src/**/layout.jsx",
        "src/**/layout.tsx",
        "src/**/route.js",
        "src/**/route.ts"
      ]
    }),
    consoleToParent(),
    loadFontsFromTailwindSource(),
    addRenderIds(),
    reactRouter(),
    tsconfigPaths(),
    aliases(),
    layoutWrapperPlugin()
  ],
  resolve: {
    alias: {
      lodash: "lodash-es",
      "npm:stripe": "stripe",
      stripe: path5.resolve(__vite_injected_original_dirname3, "./src/__create/stripe"),
      "@auth/create/react": "@hono/auth-js/react",
      "@auth/create": path5.resolve(__vite_injected_original_dirname3, "./src/__create/@auth/create"),
      "@": path5.resolve(__vite_injected_original_dirname3, "src")
    },
    dedupe: ["react", "react-dom"]
  },
  clearScreen: false,
  server: {
    allowedHosts: true,
    host: "0.0.0.0",
    port: 3001,
    hmr: {
      overlay: false
    },
    warmup: {
      clientFiles: ["./src/app/**/*", "./src/app/root.tsx", "./src/app/routes.ts"]
    }
  }
});
export {
  vite_config_default as default
};
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsidml0ZS5jb25maWcudHMiLCAicGx1Z2lucy9hZGRSZW5kZXJJZHMudHMiLCAicGx1Z2lucy9hbGlhc2VzLnRzIiwgInBsdWdpbnMvY29uc29sZS10by1wYXJlbnQudHMiLCAicGx1Z2lucy9sYXlvdXRzLnRzIiwgInBsdWdpbnMvbG9hZEZvbnRzRnJvbVRhaWx3aW5kU291cmNlLnRzIiwgInBsdWdpbnMvbmV4dFB1YmxpY1Byb2Nlc3NFbnYudHMiLCAicGx1Z2lucy9yZXN0YXJ0LnRzIiwgInBsdWdpbnMvcmVzdGFydEVudkZpbGVDaGFuZ2UudHMiXSwKICAic291cmNlc0NvbnRlbnQiOiBbImNvbnN0IF9fdml0ZV9pbmplY3RlZF9vcmlnaW5hbF9kaXJuYW1lID0gXCIvVXNlcnMvamFja2x1L0RvY3VtZW50cy90cnVraXEvdHJ1a2lxL2FwcHMvd2ViXCI7Y29uc3QgX192aXRlX2luamVjdGVkX29yaWdpbmFsX2ZpbGVuYW1lID0gXCIvVXNlcnMvamFja2x1L0RvY3VtZW50cy90cnVraXEvdHJ1a2lxL2FwcHMvd2ViL3ZpdGUuY29uZmlnLnRzXCI7Y29uc3QgX192aXRlX2luamVjdGVkX29yaWdpbmFsX2ltcG9ydF9tZXRhX3VybCA9IFwiZmlsZTovLy9Vc2Vycy9qYWNrbHUvRG9jdW1lbnRzL3RydWtpcS90cnVraXEvYXBwcy93ZWIvdml0ZS5jb25maWcudHNcIjtpbXBvcnQgcGF0aCBmcm9tICdub2RlOnBhdGgnO1xuaW1wb3J0IHsgcmVhY3RSb3V0ZXIgfSBmcm9tICdAcmVhY3Qtcm91dGVyL2Rldi92aXRlJztcbmltcG9ydCB7IHJlYWN0Um91dGVySG9ub1NlcnZlciB9IGZyb20gJ3JlYWN0LXJvdXRlci1ob25vLXNlcnZlci9kZXYnO1xuaW1wb3J0IHsgZGVmaW5lQ29uZmlnIH0gZnJvbSAndml0ZSc7XG5pbXBvcnQgYmFiZWwgZnJvbSAndml0ZS1wbHVnaW4tYmFiZWwnO1xuaW1wb3J0IHRzY29uZmlnUGF0aHMgZnJvbSAndml0ZS10c2NvbmZpZy1wYXRocyc7XG5pbXBvcnQgeyBhZGRSZW5kZXJJZHMgfSBmcm9tICcuL3BsdWdpbnMvYWRkUmVuZGVySWRzJztcbmltcG9ydCB7IGFsaWFzZXMgfSBmcm9tICcuL3BsdWdpbnMvYWxpYXNlcyc7XG5pbXBvcnQgY29uc29sZVRvUGFyZW50IGZyb20gJy4vcGx1Z2lucy9jb25zb2xlLXRvLXBhcmVudCc7XG5pbXBvcnQgeyBsYXlvdXRXcmFwcGVyUGx1Z2luIH0gZnJvbSAnLi9wbHVnaW5zL2xheW91dHMnO1xuaW1wb3J0IHsgbG9hZEZvbnRzRnJvbVRhaWx3aW5kU291cmNlIH0gZnJvbSAnLi9wbHVnaW5zL2xvYWRGb250c0Zyb21UYWlsd2luZFNvdXJjZSc7XG5pbXBvcnQgeyBuZXh0UHVibGljUHJvY2Vzc0VudiB9IGZyb20gJy4vcGx1Z2lucy9uZXh0UHVibGljUHJvY2Vzc0Vudic7XG5pbXBvcnQgeyByZXN0YXJ0IH0gZnJvbSAnLi9wbHVnaW5zL3Jlc3RhcnQnO1xuaW1wb3J0IHsgcmVzdGFydEVudkZpbGVDaGFuZ2UgfSBmcm9tICcuL3BsdWdpbnMvcmVzdGFydEVudkZpbGVDaGFuZ2UnO1xuXG5leHBvcnQgZGVmYXVsdCBkZWZpbmVDb25maWcoe1xuICAvLyBLZWVwIHRoZW0gYXZhaWxhYmxlIHZpYSBpbXBvcnQubWV0YS5lbnYuTkVYVF9QVUJMSUNfKlxuICBlbnZQcmVmaXg6ICdORVhUX1BVQkxJQ18nLFxuICAvLyBTU1IgYnVpbGQgb3B0aW9ucyB0byBzdXBwb3J0IHRvcC1sZXZlbCBhd2FpdFxuICBzc3I6IHtcbiAgICB0YXJnZXQ6ICdub2RlJyxcbiAgfSxcbiAgYnVpbGQ6IHtcbiAgICB0YXJnZXQ6ICdlc25leHQnLFxuICB9LFxuICBlc2J1aWxkOiB7XG4gICAgdGFyZ2V0OiAnZXNuZXh0JyxcbiAgfSxcbiAgb3B0aW1pemVEZXBzOiB7XG4gICAgLy8gRXhwbGljaXRseSBpbmNsdWRlIGRlcGVuZGVuY2llcyB0aGF0IG5lZWQgQ0pTIHRvIEVTTSBjb252ZXJzaW9uXG4gICAgaW5jbHVkZTogW1xuICAgICAgJ2Zhc3QtZ2xvYicsXG4gICAgICAnbHVjaWRlLXJlYWN0JyxcbiAgICAgICdmYXN0LWRlZXAtZXF1YWwnLFxuICAgICAgJ3VzZS1zeW5jLWV4dGVybmFsLXN0b3JlJyxcbiAgICAgICd1c2Utc3luYy1leHRlcm5hbC1zdG9yZS9zaGltJyxcbiAgICAgICd1c2Utc3luYy1leHRlcm5hbC1zdG9yZS9zaGltL3dpdGgtc2VsZWN0b3InLFxuICAgIF0sXG4gICAgZXhjbHVkZTogW1xuICAgICAgJ0Bob25vL2F1dGgtanMvcmVhY3QnLFxuICAgICAgJ0Bob25vL2F1dGgtanMnLFxuICAgICAgJ0BhdXRoL2NvcmUnLFxuICAgICAgJ2hvbm8vY29udGV4dC1zdG9yYWdlJyxcbiAgICAgICdAYXV0aC9jb3JlL2Vycm9ycycsXG4gICAgICAnZnNldmVudHMnLFxuICAgICAgJ2xpZ2h0bmluZ2NzcycsXG4gICAgICAndml0ZScsXG4gICAgICAnZXNidWlsZCcsXG4gICAgXSxcbiAgfSxcbiAgbG9nTGV2ZWw6ICdpbmZvJyxcbiAgcGx1Z2luczogW1xuICAgIG5leHRQdWJsaWNQcm9jZXNzRW52KCksXG4gICAgcmVzdGFydEVudkZpbGVDaGFuZ2UoKSxcbiAgICByZWFjdFJvdXRlckhvbm9TZXJ2ZXIoe1xuICAgICAgc2VydmVyRW50cnlQb2ludDogJy4vX19jcmVhdGUvaW5kZXgudHMnLFxuICAgICAgcnVudGltZTogJ25vZGUnLFxuICAgIH0pLFxuICAgIGJhYmVsKHtcbiAgICAgIGluY2x1ZGU6IFsnc3JjLyoqLyoue2pzLGpzeCx0cyx0c3h9J10sIC8vIG9yIFJlZ0V4cDogL3NyY1xcLy4qXFwuW3RqXXN4PyQvXG4gICAgICBleGNsdWRlOiAvbm9kZV9tb2R1bGVzLywgLy8gc2tpcCBldmVyeXRoaW5nIGVsc2VcbiAgICAgIGJhYmVsQ29uZmlnOiB7XG4gICAgICAgIGJhYmVscmM6IGZhbHNlLCAvLyBkb25cdTIwMTl0IG1lcmdlIG90aGVyIEJhYmVsIGZpbGVzXG4gICAgICAgIGNvbmZpZ0ZpbGU6IGZhbHNlLFxuICAgICAgICBwbHVnaW5zOiBbJ3N0eWxlZC1qc3gvYmFiZWwnXSxcbiAgICAgIH0sXG4gICAgfSksXG4gICAgcmVzdGFydCh7XG4gICAgICByZXN0YXJ0OiBbXG4gICAgICAgICdzcmMvKiovcGFnZS5qc3gnLFxuICAgICAgICAnc3JjLyoqL3BhZ2UudHN4JyxcbiAgICAgICAgJ3NyYy8qKi9sYXlvdXQuanN4JyxcbiAgICAgICAgJ3NyYy8qKi9sYXlvdXQudHN4JyxcbiAgICAgICAgJ3NyYy8qKi9yb3V0ZS5qcycsXG4gICAgICAgICdzcmMvKiovcm91dGUudHMnLFxuICAgICAgXSxcbiAgICB9KSxcbiAgICBjb25zb2xlVG9QYXJlbnQoKSxcbiAgICBsb2FkRm9udHNGcm9tVGFpbHdpbmRTb3VyY2UoKSxcbiAgICBhZGRSZW5kZXJJZHMoKSxcbiAgICByZWFjdFJvdXRlcigpLFxuICAgIHRzY29uZmlnUGF0aHMoKSxcbiAgICBhbGlhc2VzKCksXG4gICAgbGF5b3V0V3JhcHBlclBsdWdpbigpLFxuICBdLFxuICByZXNvbHZlOiB7XG4gICAgYWxpYXM6IHtcbiAgICAgIGxvZGFzaDogJ2xvZGFzaC1lcycsXG4gICAgICAnbnBtOnN0cmlwZSc6ICdzdHJpcGUnLFxuICAgICAgc3RyaXBlOiBwYXRoLnJlc29sdmUoX19kaXJuYW1lLCAnLi9zcmMvX19jcmVhdGUvc3RyaXBlJyksXG4gICAgICAnQGF1dGgvY3JlYXRlL3JlYWN0JzogJ0Bob25vL2F1dGgtanMvcmVhY3QnLFxuICAgICAgJ0BhdXRoL2NyZWF0ZSc6IHBhdGgucmVzb2x2ZShfX2Rpcm5hbWUsICcuL3NyYy9fX2NyZWF0ZS9AYXV0aC9jcmVhdGUnKSxcbiAgICAgICdAJzogcGF0aC5yZXNvbHZlKF9fZGlybmFtZSwgJ3NyYycpLFxuICAgIH0sXG4gICAgZGVkdXBlOiBbJ3JlYWN0JywgJ3JlYWN0LWRvbSddLFxuICB9LFxuICBjbGVhclNjcmVlbjogZmFsc2UsXG4gIHNlcnZlcjoge1xuICAgIGFsbG93ZWRIb3N0czogdHJ1ZSxcbiAgICBob3N0OiAnMC4wLjAuMCcsXG4gICAgcG9ydDogMzAwMSxcbiAgICBobXI6IHtcbiAgICAgIG92ZXJsYXk6IGZhbHNlLFxuICAgIH0sXG4gICAgd2FybXVwOiB7XG4gICAgICBjbGllbnRGaWxlczogWycuL3NyYy9hcHAvKiovKicsICcuL3NyYy9hcHAvcm9vdC50c3gnLCAnLi9zcmMvYXBwL3JvdXRlcy50cyddLFxuICAgIH0sXG4gIH0sXG59KTtcbiIsICJjb25zdCBfX3ZpdGVfaW5qZWN0ZWRfb3JpZ2luYWxfZGlybmFtZSA9IFwiL1VzZXJzL2phY2tsdS9Eb2N1bWVudHMvdHJ1a2lxL3RydWtpcS9hcHBzL3dlYi9wbHVnaW5zXCI7Y29uc3QgX192aXRlX2luamVjdGVkX29yaWdpbmFsX2ZpbGVuYW1lID0gXCIvVXNlcnMvamFja2x1L0RvY3VtZW50cy90cnVraXEvdHJ1a2lxL2FwcHMvd2ViL3BsdWdpbnMvYWRkUmVuZGVySWRzLnRzXCI7Y29uc3QgX192aXRlX2luamVjdGVkX29yaWdpbmFsX2ltcG9ydF9tZXRhX3VybCA9IFwiZmlsZTovLy9Vc2Vycy9qYWNrbHUvRG9jdW1lbnRzL3RydWtpcS90cnVraXEvYXBwcy93ZWIvcGx1Z2lucy9hZGRSZW5kZXJJZHMudHNcIjtpbXBvcnQgKiBhcyBiYWJlbCBmcm9tICdAYmFiZWwvY29yZSc7XG5pbXBvcnQgdHlwZSB7IFBsdWdpbk9wdGlvbiB9IGZyb20gJ3ZpdGUnO1xuaW1wb3J0IHR5cGUgeyBOb2RlUGF0aCwgUGx1Z2luT2JqIH0gZnJvbSAnQGJhYmVsL2NvcmUnO1xuaW1wb3J0IHR5cGUgeyBKU1hFbGVtZW50IH0gZnJvbSAnQGJhYmVsL3R5cGVzJztcbmltcG9ydCB0eXBlICogYXMgdCBmcm9tICdAYmFiZWwvdHlwZXMnO1xuXG5pbXBvcnQgeyBjcmVhdGVIYXNoIH0gZnJvbSAnbm9kZTpjcnlwdG8nO1xuZnVuY3Rpb24gZ2VuSWQoZmlsZTogc3RyaW5nLCBsb2M6IHsgbGluZTogbnVtYmVyOyBjb2w6IG51bWJlciB9KSB7XG4gIHJldHVybiBgcmVuZGVyLSR7Y3JlYXRlSGFzaCgnc2hhMScpXG4gICAgLnVwZGF0ZShgJHtmaWxlfToke2xvYy5saW5lfToke2xvYy5jb2x9YClcbiAgICAuZGlnZXN0KCdoZXgnKVxuICAgIC5zbGljZSgwLCA4KX1gO1xufVxuXG5leHBvcnQgaW50ZXJmYWNlIEJhYmVsQVBJIHtcbiAgdHlwZXM6IHR5cGVvZiB0O1xufVxuY29uc3QgaWRUb0pzeCA9IHsgY3VycmVudDoge30gYXMgUmVjb3JkPHN0cmluZywgeyBjb2RlOiBzdHJpbmcgfT4gfTtcblxuY29uc3QgZ2V0UmVuZGVySWRWaXNpdG9yID1cbiAgKHsgZmlsZW5hbWUgfTogeyBmaWxlbmFtZTogc3RyaW5nIH0pID0+XG4gIChhcGk6IEJhYmVsQVBJKTogUGx1Z2luT2JqID0+IHtcbiAgICBjb25zdCB7IHR5cGVzOiB0IH0gPSBhcGk7XG5cbiAgICByZXR1cm4ge1xuICAgICAgdmlzaXRvcjoge1xuICAgICAgICBKU1hFbGVtZW50KHBhdGg6IE5vZGVQYXRoPEpTWEVsZW1lbnQ+KSB7XG4gICAgICAgICAgY29uc3Qgb3BlbmluZyA9IHBhdGgubm9kZS5vcGVuaW5nRWxlbWVudDtcblxuICAgICAgICAgIC8vIFdlIG9ubHkgY2FyZSBhYm91dCA8dGFnPiB3aGVyZSB0YWcgaXMgbG93ZXJjYXNlIChIVE1MXHUwMEEwaW50cmluc2ljKVxuICAgICAgICAgIGlmICghdC5pc0pTWElkZW50aWZpZXIob3BlbmluZy5uYW1lKSkgcmV0dXJuO1xuICAgICAgICAgIGNvbnN0IHRhZ05hbWUgPSBvcGVuaW5nLm5hbWUubmFtZTtcbiAgICAgICAgICBpZiAodGFnTmFtZSAhPT0gdGFnTmFtZS50b0xvd2VyQ2FzZSgpKSByZXR1cm47IC8vIHNraXAgY29tcG9uZW50c1xuICAgICAgICAgIGlmIChcbiAgICAgICAgICAgIFtcbiAgICAgICAgICAgICAgJ2h0bWwnLFxuICAgICAgICAgICAgICAnaGVhZCcsXG4gICAgICAgICAgICAgICdib2R5JyxcbiAgICAgICAgICAgICAgJ3RpdGxlJyxcbiAgICAgICAgICAgICAgJ21ldGEnLFxuICAgICAgICAgICAgICAnbGluaycsXG4gICAgICAgICAgICAgICdzY3JpcHQnLFxuICAgICAgICAgICAgICAnc3R5bGUnLFxuICAgICAgICAgICAgICAnbm9zY3JpcHQnLFxuICAgICAgICAgICAgICAnYmFzZScsXG4gICAgICAgICAgICAgICd0ZW1wbGF0ZScsXG4gICAgICAgICAgICAgICdpZnJhbWUnLFxuICAgICAgICAgICAgICAnc3ZnJyxcbiAgICAgICAgICAgICAgJ21hdGgnLFxuICAgICAgICAgICAgICAnc2xvdCcsXG4gICAgICAgICAgICAgICdwaWN0dXJlJyxcbiAgICAgICAgICAgICAgJ3NvdXJjZScsXG4gICAgICAgICAgICAgICdjYW52YXMnLFxuICAgICAgICAgICAgICAndmlkZW8nLFxuICAgICAgICAgICAgICAnYXVkaW8nLFxuICAgICAgICAgICAgICAnb2JqZWN0JyxcbiAgICAgICAgICAgICAgJ2VtYmVkJyxcbiAgICAgICAgICAgICAgJ3BhcmFtJyxcbiAgICAgICAgICAgICAgJ3RyYWNrJyxcbiAgICAgICAgICAgIF0uaW5jbHVkZXModGFnTmFtZSlcbiAgICAgICAgICApXG4gICAgICAgICAgICByZXR1cm47IC8vIHNraXAgaHRtbCBlbGVtZW50cyB0aGF0IGRvIG5vdCByZW5kZXIgdG8gdGhlIERPTVxuXG4gICAgICAgICAgLy8gSWYgaXQgYWxyZWFkeSBoYXMgYSByZW5kZXJJZCBwcm9wLCBsZWF2ZSBpdCBhbG9uZVxuICAgICAgICAgIGNvbnN0IGhhc1JlbmRlcklkID0gb3BlbmluZy5hdHRyaWJ1dGVzLnNvbWUoXG4gICAgICAgICAgICAoYXR0cikgPT5cbiAgICAgICAgICAgICAgdC5pc0pTWEF0dHJpYnV0ZShhdHRyKSAmJlxuICAgICAgICAgICAgICB0LmlzSlNYSWRlbnRpZmllcihhdHRyLm5hbWUpICYmXG4gICAgICAgICAgICAgIGF0dHIubmFtZS5uYW1lID09PSAncmVuZGVySWQnXG4gICAgICAgICAgKTtcbiAgICAgICAgICBpZiAoaGFzUmVuZGVySWQpIHJldHVybjtcbiAgICAgICAgICBjb25zdCBzdGFydCA9IHBhdGgubm9kZS5sb2M/LnN0YXJ0ID8/IHtcbiAgICAgICAgICAgIGxpbmU6IE1hdGguZmxvb3IoTWF0aC5yYW5kb20oKSAqIDEwMDApLFxuICAgICAgICAgICAgY29sdW1uOiBNYXRoLmZsb29yKE1hdGgucmFuZG9tKCkgKiAxMDApLFxuICAgICAgICAgIH07XG4gICAgICAgICAgY29uc3QgcmVuZGVySWQgPSBnZW5JZChmaWxlbmFtZSwge1xuICAgICAgICAgICAgbGluZTogc3RhcnQubGluZSxcbiAgICAgICAgICAgIGNvbDogc3RhcnQuY29sdW1uLFxuICAgICAgICAgIH0pO1xuXG4gICAgICAgICAgLy8gRW5zdXJlIFBvbHltb3JwaGljQ29tcG9uZW50IGltcG9ydCBleGlzdHMgYXQgdG9wXHUyMDExbGV2ZWxcbiAgICAgICAgICBjb25zdCBwcm9ncmFtID0gcGF0aC5maW5kUGFyZW50KChwKSA9PiBwLmlzUHJvZ3JhbSgpKTtcbiAgICAgICAgICBpZiAoIXByb2dyYW0pIHtcbiAgICAgICAgICAgIGNvbnNvbGUud2FybihcbiAgICAgICAgICAgICAgYE5vIHByb2dyYW0gZm91bmQgZm9yICR7ZmlsZW5hbWV9IHNvIHVuYWJsZSB0byBhZGQgQ3JlYXRlUG9seW1vcnBoaWNDb21wb25lbnQgaW1wb3J0YFxuICAgICAgICAgICAgKTtcbiAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICB9XG4gICAgICAgICAgaWRUb0pzeC5jdXJyZW50W3JlbmRlcklkXSA9IHsgY29kZTogcGF0aC5nZXRTb3VyY2UoKSB9O1xuXG4gICAgICAgICAgY29uc3QgYm9keSA9IHByb2dyYW0uZ2V0KCdib2R5Jyk7XG4gICAgICAgICAgY29uc3QgYWxyZWFkeUltcG9ydGVkID1cbiAgICAgICAgICAgIEFycmF5LmlzQXJyYXkoYm9keSkgJiZcbiAgICAgICAgICAgIGJvZHkuc29tZShcbiAgICAgICAgICAgICAgKHApID0+XG4gICAgICAgICAgICAgICAgdC5pc0ltcG9ydERlY2xhcmF0aW9uKHAubm9kZSkgJiZcbiAgICAgICAgICAgICAgICBwLm5vZGUuc291cmNlLnZhbHVlID09PSAnQC9fX2NyZWF0ZS9Qb2x5bW9ycGhpY0NvbXBvbmVudCdcbiAgICAgICAgICAgICk7XG4gICAgICAgICAgaWYgKCFhbHJlYWR5SW1wb3J0ZWQpIHtcbiAgICAgICAgICAgIGNvbnN0IGltcG9ydERlY2wgPSB0LmltcG9ydERlY2xhcmF0aW9uKFxuICAgICAgICAgICAgICBbdC5pbXBvcnREZWZhdWx0U3BlY2lmaWVyKHQuaWRlbnRpZmllcignQ3JlYXRlUG9seW1vcnBoaWNDb21wb25lbnQnKSldLFxuICAgICAgICAgICAgICB0LnN0cmluZ0xpdGVyYWwoJ0AvX19jcmVhdGUvUG9seW1vcnBoaWNDb21wb25lbnQnKVxuICAgICAgICAgICAgKTtcbiAgICAgICAgICAgIGNvbnN0IGZpcnN0SW1wb3J0ID0gQXJyYXkuaXNBcnJheShib2R5KVxuICAgICAgICAgICAgICA/IGJvZHkuZmluZEluZGV4KChwKSA9PiBwLmlzSW1wb3J0RGVjbGFyYXRpb24oKSlcbiAgICAgICAgICAgICAgOiAtMTtcbiAgICAgICAgICAgIGlmIChmaXJzdEltcG9ydCA9PT0gLTEpIHtcbiAgICAgICAgICAgICAgcHJvZ3JhbS51bnNoaWZ0Q29udGFpbmVyKCdib2R5JywgaW1wb3J0RGVjbCk7XG4gICAgICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgICAgICBib2R5W2ZpcnN0SW1wb3J0XS5pbnNlcnRCZWZvcmUoaW1wb3J0RGVjbCk7XG4gICAgICAgICAgICB9XG4gICAgICAgICAgfVxuXG4gICAgICAgICAgLy8gQ2xvbmUgZXhpc3RpbmcgYXR0cmlidXRlcyBhbmQgYWRkIG91ciBvd25cbiAgICAgICAgICBjb25zdCBuZXdBdHRyaWJ1dGVzID0gW1xuICAgICAgICAgICAgLi4ub3BlbmluZy5hdHRyaWJ1dGVzLFxuICAgICAgICAgICAgdC5qc3hBdHRyaWJ1dGUodC5qc3hJZGVudGlmaWVyKCdyZW5kZXJJZCcpLCB0LnN0cmluZ0xpdGVyYWwocmVuZGVySWQpKSxcbiAgICAgICAgICAgIHQuanN4QXR0cmlidXRlKHQuanN4SWRlbnRpZmllcignYXMnKSwgdC5zdHJpbmdMaXRlcmFsKHRhZ05hbWUpKSxcbiAgICAgICAgICBdO1xuXG4gICAgICAgICAgY29uc3QgbmV3T3BlbmluZyA9IHQuanN4T3BlbmluZ0VsZW1lbnQoXG4gICAgICAgICAgICB0LmpzeElkZW50aWZpZXIoJ0NyZWF0ZVBvbHltb3JwaGljQ29tcG9uZW50JyksXG4gICAgICAgICAgICBuZXdBdHRyaWJ1dGVzLFxuICAgICAgICAgICAgb3BlbmluZy5zZWxmQ2xvc2luZ1xuICAgICAgICAgICk7XG4gICAgICAgICAgY29uc3QgbmV3Q2xvc2luZyA9IG9wZW5pbmcuc2VsZkNsb3NpbmdcbiAgICAgICAgICAgID8gbnVsbFxuICAgICAgICAgICAgOiB0LmpzeENsb3NpbmdFbGVtZW50KHQuanN4SWRlbnRpZmllcignQ3JlYXRlUG9seW1vcnBoaWNDb21wb25lbnQnKSk7XG5cbiAgICAgICAgICBjb25zdCB3cmFwcGVkID0gdC5qc3hFbGVtZW50KFxuICAgICAgICAgICAgbmV3T3BlbmluZyxcbiAgICAgICAgICAgIG5ld0Nsb3NpbmcsXG4gICAgICAgICAgICBwYXRoLm5vZGUuY2hpbGRyZW4sXG4gICAgICAgICAgICBvcGVuaW5nLnNlbGZDbG9zaW5nXG4gICAgICAgICAgKTtcblxuICAgICAgICAgIHBhdGgucmVwbGFjZVdpdGgod3JhcHBlZCk7XG4gICAgICAgIH0sXG4gICAgICB9LFxuICAgIH07XG4gIH07XG5cbmV4cG9ydCBmdW5jdGlvbiBhZGRSZW5kZXJJZHMoKTogUGx1Z2luT3B0aW9uIHtcbiAgcmV0dXJuIHtcbiAgICBuYW1lOiAnYWRkLXJlbmRlci1pZHMnLFxuICAgIGVuZm9yY2U6ICdwcmUnLFxuICAgIGFzeW5jIHRyYW5zZm9ybShjb2RlLCBpZCkge1xuICAgICAgLy8gbmVlZCBhbGwgbW9kdWxlIGZpbGVzIEFORCB0aGUgbm9MYXlvdXQgcXVlcnkgKGxheW91dCB3cmFwcGVyIHBsdWdpbilcbiAgICAgIGlmICghL1xcLihbY21dP1tqdF1zeCkoXFw/bm9MYXlvdXQpPyQvLnRlc3QoaWQpKSB7XG4gICAgICAgIHJldHVybiBudWxsO1xuICAgICAgfVxuICAgICAgaWYgKCFpZC5pbmNsdWRlcygnYXBwcy93ZWIvc3JjLycpKSB7XG4gICAgICAgIHJldHVybiBudWxsO1xuICAgICAgfVxuXG4gICAgICBjb25zdCByZXN1bHQgPSBhd2FpdCBiYWJlbC50cmFuc2Zvcm1Bc3luYyhjb2RlLCB7XG4gICAgICAgIGZpbGVuYW1lOiBpZCxcbiAgICAgICAgc291cmNlTWFwczogdHJ1ZSxcbiAgICAgICAgYmFiZWxyYzogZmFsc2UsXG4gICAgICAgIGNvbmZpZ0ZpbGU6IGZhbHNlLFxuICAgICAgICBwcmVzZXRzOiBbWydAYmFiZWwvcHJlc2V0LXJlYWN0JywgeyBydW50aW1lOiAnYXV0b21hdGljJyB9XSwgJ0BiYWJlbC9wcmVzZXQtdHlwZXNjcmlwdCddLFxuICAgICAgICBwbHVnaW5zOiBbZ2V0UmVuZGVySWRWaXNpdG9yKHsgZmlsZW5hbWU6IGlkIH0pXSxcbiAgICAgIH0pO1xuXG4gICAgICBpZiAoIXJlc3VsdCkgcmV0dXJuIG51bGw7XG4gICAgICByZXR1cm4geyBjb2RlOiByZXN1bHQuY29kZSA/PyBjb2RlLCBtYXA6IHJlc3VsdC5tYXAgfTtcbiAgICB9LFxuXG4gICAgYXBpOiB7XG4gICAgICBnZXRSZW5kZXJJZE1hcCgpIHtcbiAgICAgICAgcmV0dXJuIGlkVG9Kc3guY3VycmVudDtcbiAgICAgIH0sXG4gICAgfSxcbiAgfTtcbn1cbiIsICJjb25zdCBfX3ZpdGVfaW5qZWN0ZWRfb3JpZ2luYWxfZGlybmFtZSA9IFwiL1VzZXJzL2phY2tsdS9Eb2N1bWVudHMvdHJ1a2lxL3RydWtpcS9hcHBzL3dlYi9wbHVnaW5zXCI7Y29uc3QgX192aXRlX2luamVjdGVkX29yaWdpbmFsX2ZpbGVuYW1lID0gXCIvVXNlcnMvamFja2x1L0RvY3VtZW50cy90cnVraXEvdHJ1a2lxL2FwcHMvd2ViL3BsdWdpbnMvYWxpYXNlcy50c1wiO2NvbnN0IF9fdml0ZV9pbmplY3RlZF9vcmlnaW5hbF9pbXBvcnRfbWV0YV91cmwgPSBcImZpbGU6Ly8vVXNlcnMvamFja2x1L0RvY3VtZW50cy90cnVraXEvdHJ1a2lxL2FwcHMvd2ViL3BsdWdpbnMvYWxpYXNlcy50c1wiO2ltcG9ydCBwYXRoIGZyb20gJ25vZGU6cGF0aCc7XG5pbXBvcnQgdHlwZSB7IFBsdWdpbiB9IGZyb20gJ3ZpdGUnO1xuaW1wb3J0IHsgZXhpc3RzU3luYyB9IGZyb20gJ25vZGU6ZnMnO1xuXG5leHBvcnQgZnVuY3Rpb24gYWxpYXNlcygpOiBQbHVnaW4ge1xuICByZXR1cm4ge1xuICAgIGVuZm9yY2U6ICdwcmUnLCAvLyBydW4gYXMgZWFybHkgYXMgcG9zc2libGVcbiAgICBuYW1lOiAnYXBpLWF3YXJlLWFsaWFzJyxcbiAgICByZXNvbHZlSWQoc291cmNlOiBzdHJpbmcsIGltcG9ydGVyPzogc3RyaW5nKSB7XG4gICAgICBpZiAoIXNvdXJjZS5zdGFydHNXaXRoKCdALycpKSByZXR1cm47XG4gICAgICBjb25zdCBzb3VyY2VQYXRoID0gc291cmNlLnNsaWNlKCdALycubGVuZ3RoKTtcbiAgICAgIGNvbnN0IGV4dGVuc2lvbnMgPSBbJy50cycsICcuanMnLCAnLnRzeCcsICcuanN4J107XG5cbiAgICAgIGZvciAoY29uc3QgZXh0IG9mIGV4dGVuc2lvbnMpIHtcbiAgICAgICAgY29uc3QgZmlsZVBhdGggPSBwYXRoLnJlc29sdmUoX19kaXJuYW1lLCAnLi4vJywgJ3NyYycsIGAuLyR7c291cmNlUGF0aH0ke2V4dH1gKTtcblxuICAgICAgICBpZiAoZXhpc3RzU3luYyhmaWxlUGF0aCkpIHtcbiAgICAgICAgICByZXR1cm4gZmlsZVBhdGg7XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICAgIHJldHVybjtcbiAgICB9LFxuICB9O1xufVxuIiwgImNvbnN0IF9fdml0ZV9pbmplY3RlZF9vcmlnaW5hbF9kaXJuYW1lID0gXCIvVXNlcnMvamFja2x1L0RvY3VtZW50cy90cnVraXEvdHJ1a2lxL2FwcHMvd2ViL3BsdWdpbnNcIjtjb25zdCBfX3ZpdGVfaW5qZWN0ZWRfb3JpZ2luYWxfZmlsZW5hbWUgPSBcIi9Vc2Vycy9qYWNrbHUvRG9jdW1lbnRzL3RydWtpcS90cnVraXEvYXBwcy93ZWIvcGx1Z2lucy9jb25zb2xlLXRvLXBhcmVudC50c1wiO2NvbnN0IF9fdml0ZV9pbmplY3RlZF9vcmlnaW5hbF9pbXBvcnRfbWV0YV91cmwgPSBcImZpbGU6Ly8vVXNlcnMvamFja2x1L0RvY3VtZW50cy90cnVraXEvdHJ1a2lxL2FwcHMvd2ViL3BsdWdpbnMvY29uc29sZS10by1wYXJlbnQudHNcIjtpbXBvcnQgdHlwZSB7IFBsdWdpbiB9IGZyb20gJ3ZpdGUnO1xuXG4vKipcbiAqIEEgVml0ZSBwbHVnaW4gdGhhdCBpbmplY3RzIGEgc2VsZi1leGVjdXRpbmcgYnVuZGxlIGludG8gZXZlcnkgbW9kdWxlXG4gKiB0byBmb3J3YXJkIGNvbnNvbGUgbWVzc2FnZXMgdG8gdGhlIHBhcmVudCB3aW5kb3cuXG4gKi9cbmV4cG9ydCBkZWZhdWx0IGZ1bmN0aW9uIGNvbnNvbGVUb1BhcmVudCgpOiBQbHVnaW4ge1xuICBjb25zdCB2aXJ0SWQgPSAnXFwwdmlydHVhbDpjb25zb2xlLXRvLXBhcmVudCc7XG5cbiAgcmV0dXJuIHtcbiAgICBuYW1lOiAndml0ZS1jb25zb2xlLXRvLXBhcmVudCcsXG4gICAgYXBwbHk6ICdzZXJ2ZScsXG4gICAgcmVzb2x2ZUlkKGlkKSB7XG4gICAgICBpZiAoaWQgPT09IHZpcnRJZCkgcmV0dXJuIGlkO1xuICAgIH0sXG4gICAgbG9hZChpZCkge1xuICAgICAgaWYgKGlkICE9PSB2aXJ0SWQpIHJldHVybjtcblxuICAgICAgcmV0dXJuIGBcbihmdW5jdGlvbiAoKSB7XG4gIGlmICh0eXBlb2Ygd2luZG93ID09PSAndW5kZWZpbmVkJykgcmV0dXJuO1xuICBpZiAoIXdpbmRvdyB8fCB3aW5kb3cucGFyZW50ID09PSB3aW5kb3cpIHJldHVybjtcblxuICBjb25zdCBhbGxvdyA9ICcqJztcbiAgY29uc3QgYWxsb3dlZCA9IChvcmlnaW4pID0+XG4gICAgYWxsb3cgPT09ICcqJyB8fFxuICAgIChBcnJheS5pc0FycmF5KGFsbG93KSA/IGFsbG93LmluY2x1ZGVzKG9yaWdpbikgOiBhbGxvdyA9PT0gb3JpZ2luKTtcblxuICBmdW5jdGlvbiBzYWZlU3RyaW5naWZ5KHZhbHVlKSB7XG4gICAgcmV0dXJuIEpTT04uc3RyaW5naWZ5KHZhbHVlLCAoX2ssIHYpID0+IHtcbiAgICAgIGlmICh2IGluc3RhbmNlb2YgRGF0ZSkgcmV0dXJuIHsgX190OiAnRGF0ZScsIHY6IHYudG9JU09TdHJpbmcoKSB9O1xuICAgICAgaWYgKHYgaW5zdGFuY2VvZiBFcnJvcilcbiAgICAgICAgcmV0dXJuIHsgX190OiAnRXJyb3InLCB2OiB7IG5hbWU6IHYubmFtZSwgbWVzc2FnZTogdi5tZXNzYWdlLCBzdGFjazogdi5zdGFjayB9IH07XG4gICAgICByZXR1cm4gdjtcbiAgICB9KTtcbiAgfVxuXG4gIGZ1bmN0aW9uIGZvcm1hdChhcmdzKSB7XG4gICAgaWYgKCFhcmdzLmxlbmd0aCkgcmV0dXJuICcnO1xuICAgIGNvbnN0IGZpcnN0ID0gYXJnc1swXTtcbiAgICBpZiAodHlwZW9mIGZpcnN0ICE9PSAnc3RyaW5nJykge1xuICAgICAgcmV0dXJuIGFyZ3MubWFwKFN0cmluZykuam9pbignICcpO1xuICAgIH1cbiAgICBsZXQgaW5kZXggPSAxO1xuICAgIGNvbnN0IG91dCA9IGZpcnN0LnJlcGxhY2UoLyVbc2RpZmpvT2MlXS9nLCAobSkgPT4ge1xuICAgICAgaWYgKG0gPT09ICclJScpIHJldHVybiAnJSc7XG4gICAgICBpZiAobSA9PT0gJyVjJykgeyBpbmRleCsrOyByZXR1cm4gJyc7IH0gLy8gc3dhbGxvdyBDU1Mgc3R5bGVzXG4gICAgICBpZiAoaW5kZXggPj0gYXJncy5sZW5ndGgpIHJldHVybiBtO1xuICAgICAgY29uc3QgdmFsID0gYXJnc1tpbmRleCsrXTtcbiAgICAgIHN3aXRjaCAobSkge1xuICAgICAgICBjYXNlICclcyc6IHJldHVybiBTdHJpbmcodmFsKTtcbiAgICAgICAgY2FzZSAnJWQnOlxuICAgICAgICBjYXNlICclaSc6IHJldHVybiBwYXJzZUludCh2YWwsIDEwKTtcbiAgICAgICAgY2FzZSAnJWYnOiByZXR1cm4gcGFyc2VGbG9hdCh2YWwpO1xuICAgICAgICBjYXNlICclaic6IHRyeSB7IHJldHVybiBKU09OLnN0cmluZ2lmeSh2YWwpOyB9IGNhdGNoIHsgcmV0dXJuICdbQ2lyY3VsYXJdJzsgfVxuICAgICAgICBjYXNlICclbyc6XG4gICAgICAgIGNhc2UgJyVPJzogdHJ5IHsgcmV0dXJuIFN0cmluZyh2YWwpOyB9IGNhdGNoIHsgcmV0dXJuICdbT2JqZWN0XSc7IH1cbiAgICAgICAgZGVmYXVsdDogcmV0dXJuIG07XG4gICAgICB9XG4gICAgfSk7XG4gICAgY29uc3QgcmVzdCA9IGFyZ3Muc2xpY2UoaW5kZXgpLm1hcChTdHJpbmcpLmpvaW4oJyAnKTtcbiAgICByZXR1cm4gcmVzdCA/IG91dCArICcgJyArIHJlc3QgOiBvdXQ7XG4gIH1cblxuICBbJ2xvZycsICdpbmZvJywgJ3dhcm4nLCAnZXJyb3InLCAnZGVidWcnLCAndGFibGUnLCAndHJhY2UnXS5mb3JFYWNoKChsZXZlbCkgPT4ge1xuICAgIGNvbnN0IG9yaWdpbmFsID0gY29uc29sZVtsZXZlbF0/LmJpbmQoY29uc29sZSk7XG4gICAgY29uc29sZVtsZXZlbF0gPSAoLi4uYXJncykgPT4ge1xuICAgICAgdHJ5IHtcbiAgICAgICAgY29uc3QgbWVzc2FnZSA9IHtcbiAgICAgICAgICB0eXBlOiAnc2FuZGJveDp3ZWI6Y29uc29sZS13cml0ZScsXG4gICAgICAgICAgX192aXRlQ29uc29sZTogdHJ1ZSxcbiAgICAgICAgICBsZXZlbCxcbiAgICAgICAgICB0ZXh0OiBmb3JtYXQoYXJncyksXG4gICAgICAgICAgYXJnczogYXJncy5tYXAoc2FmZVN0cmluZ2lmeSksXG4gICAgICAgIH07XG4gICAgICAgIHdpbmRvdy5wYXJlbnQucG9zdE1lc3NhZ2UobWVzc2FnZSwgJyonKTtcbiAgICAgIH0gY2F0Y2ggKF8pIHt9XG4gICAgICBvcmlnaW5hbD8uKC4uLmFyZ3MpO1xuICAgIH07XG4gIH0pO1xufSkoKTtcbiAgICAgIGA7XG4gICAgfSxcbiAgICB0cmFuc2Zvcm0oY29kZSwgaWQpIHtcbiAgICAgIGlmIChpZC5pbmNsdWRlcygnbm9kZV9tb2R1bGVzJykpIHJldHVybjtcbiAgICAgIGlmICghaWQuaW5jbHVkZXMoJy9hcHBzL3dlYi9zcmMvJykpIHJldHVybjtcbiAgICAgIGlmICghL1xcLihqc3x0c3xqc3h8dHN4KSQvLnRlc3QoaWQpKSByZXR1cm47XG4gICAgICByZXR1cm4ge1xuICAgICAgICBjb2RlOiBgaW1wb3J0ICcke3ZpcnRJZH0nO1xcbiR7Y29kZX1gLFxuICAgICAgICBtYXA6IG51bGwsXG4gICAgICB9O1xuICAgIH0sXG4gIH07XG59XG4iLCAiY29uc3QgX192aXRlX2luamVjdGVkX29yaWdpbmFsX2Rpcm5hbWUgPSBcIi9Vc2Vycy9qYWNrbHUvRG9jdW1lbnRzL3RydWtpcS90cnVraXEvYXBwcy93ZWIvcGx1Z2luc1wiO2NvbnN0IF9fdml0ZV9pbmplY3RlZF9vcmlnaW5hbF9maWxlbmFtZSA9IFwiL1VzZXJzL2phY2tsdS9Eb2N1bWVudHMvdHJ1a2lxL3RydWtpcS9hcHBzL3dlYi9wbHVnaW5zL2xheW91dHMudHNcIjtjb25zdCBfX3ZpdGVfaW5qZWN0ZWRfb3JpZ2luYWxfaW1wb3J0X21ldGFfdXJsID0gXCJmaWxlOi8vL1VzZXJzL2phY2tsdS9Eb2N1bWVudHMvdHJ1a2lxL3RydWtpcS9hcHBzL3dlYi9wbHVnaW5zL2xheW91dHMudHNcIjsvLyB2aXRlLXJlYWN0LWhpZXJhcmNoaWNhbC1sYXlvdXRzLnRzXG5pbXBvcnQgZnMgZnJvbSAnbm9kZTpmcyc7XG5pbXBvcnQgcGF0aCBmcm9tICdub2RlOnBhdGgnO1xuaW1wb3J0IHR5cGUgeyBQbHVnaW5Db250ZXh0IH0gZnJvbSAncm9sbHVwJztcbmltcG9ydCB7IG5vcm1hbGl6ZVBhdGgsIHRyYW5zZm9ybVdpdGhFc2J1aWxkLCB0eXBlIFBsdWdpbiB9IGZyb20gJ3ZpdGUnO1xuXG5leHBvcnQgaW50ZXJmYWNlIEhpZXJhcmNoaWNhbExheW91dE9wdGlvbnMge1xuICAvKipcbiAgICogUmVnRXhwIHRoYXQgaWRlbnRpZmllcyBhIFx1MjAxQ3BhZ2VcdTIwMUQgZmlsZS5cbiAgICogRGVmYXVsdDogICAvXFwvcGFnZVxcLihqc3g/fHRzeD8pJC9cbiAgICovXG4gIHBhZ2VQYXR0ZXJuPzogUmVnRXhwO1xuICAvKipcbiAgICogRmlsZSBuYW1lcyB0byBsb29rIGZvciB3aGVuIHNlYXJjaGluZyBmb3IgYSBsYXlvdXQgaW4gZWFjaCBkaXJlY3RvcnkuXG4gICAqIFRoZSBmaXJzdCBtYXRjaCB3aW5zLiBEZWZhdWx0OiBbJ2xheW91dC5qc3gnLCAnbGF5b3V0LnRzeCddXG4gICAqL1xuICBsYXlvdXRGaWxlcz86IHN0cmluZ1tdO1xuICAvKipcbiAgICogQWJzb2x1dGUgcGF0aHMgdGhhdCBhY3QgYXMgXHUyMDFDcm9vdHNcdTIwMUQuXG4gICAqIFRoZSB1cHdhcmQgd2FsayBzdG9wcyBvbmNlIHdlIHJlYWNoIGFueSBvZiB0aGVzZS5cbiAgICogRGVmYXVsdDogdGhlIFZpdGUgcHJvamVjdCByb290IChgY29uZmlnLnJvb3RgKVxuICAgKi9cbiAgc3JjUm9vdHM/OiBzdHJpbmdbXTtcbn1cblxuY29uc3QgREVGQVVMVF9QQUdFX1BBVFRFUk4gPSAvXFwvcGFnZVxcLihqc3g/KSQvO1xuY29uc3QgREVGQVVMVF9MQVlPVVRfRklMRVMgPSBbJ2xheW91dC5qc3gnXTtcbmNvbnN0IERFRkFVTFRfUEFSQU1fUEFUVEVSTiA9IC9cXFsoXFwuezN9KT8oW15cXF1dKylcXF0vZztcbmNvbnN0IE5PX0xBWU9VVF9RVUVSWSA9ICc/bm9MYXlvdXQuanN4JztcblxuZXhwb3J0IGZ1bmN0aW9uIGxheW91dFdyYXBwZXJQbHVnaW4odXNlck9wdHM6IEhpZXJhcmNoaWNhbExheW91dE9wdGlvbnMgPSB7fSk6IFBsdWdpbiB7XG4gIGNvbnN0IG9wdHM6IFJlcXVpcmVkPEhpZXJhcmNoaWNhbExheW91dE9wdGlvbnM+ID0ge1xuICAgIHBhZ2VQYXR0ZXJuOiB1c2VyT3B0cy5wYWdlUGF0dGVybiA/PyBERUZBVUxUX1BBR0VfUEFUVEVSTixcbiAgICBsYXlvdXRGaWxlczogdXNlck9wdHMubGF5b3V0RmlsZXMgPz8gREVGQVVMVF9MQVlPVVRfRklMRVMsXG4gICAgc3JjUm9vdHM6IHVzZXJPcHRzLnNyY1Jvb3RzID8/IFtwYXRoLmpvaW4oX19kaXJuYW1lLCAnLi4vc3JjJyldLFxuICB9O1xuXG4gIGxldCByb290ID0gJyc7XG5cbiAgcmV0dXJuIHtcbiAgICBuYW1lOiAndml0ZS1yZWFjdC1oaWVyYXJjaGljYWwtbGF5b3V0cycsXG4gICAgZW5mb3JjZTogJ3ByZScsXG5cbiAgICBjb25maWdSZXNvbHZlZChjKSB7XG4gICAgICByb290ID0gbm9ybWFsaXplUGF0aChjLnJvb3QpO1xuICAgIH0sXG5cbiAgICAvKiBcdTIwMTRcdTIwMTRcdTIwMTQgdHVybiBhbnkgICBzcmMvZm9vL2Jhci9wYWdlLnRzeCAgIGludG8gYSB3cmFwcGVyIFx1MjAxNFx1MjAxNFx1MjAxNCAqL1xuICAgIGFzeW5jIHRyYW5zZm9ybShjb2RlLCBpZCkge1xuICAgICAgaWYgKFxuICAgICAgICBvcHRzLnBhZ2VQYXR0ZXJuLnRlc3QoaWQpICYmXG4gICAgICAgICFpZC5pbmNsdWRlcyhOT19MQVlPVVRfUVVFUlkpIC8vIGF2b2lkIHdyYXBwaW5nIHRoZSBhbHJlYWR5IHdyYXBwZWQgcGFnZVxuICAgICAgKSB7XG4gICAgICAgIHJldHVybiBidWlsZFdyYXBwZXIuY2FsbCh0aGlzLCBpZCk7XG4gICAgICB9XG4gICAgICByZXR1cm4gbnVsbDtcbiAgICB9LFxuICB9O1xuXG4gIC8qKlxuICAgKiBXYWxrIGZyb20gYHBhZ2VQYXRoYCB1cHdhcmQsIGNvbGxlY3RpbmcgZWFjaCBkaXJlY3RvcnlcdTIwMTlzIGZpcnN0IG1hdGNoaW5nIGxheW91dCBmaWxlLlxuICAgKiBSZXR1cm5lZCBvcmRlcjogb3V0ZXJtb3N0IFx1MjE5MiBpbm5lcm1vc3QgKHJvb3RcdTIwMTFmaXJzdCkuXG4gICAqL1xuICBmdW5jdGlvbiBjb2xsZWN0TGF5b3V0cyhwYWdlUGF0aDogc3RyaW5nLCBvOiBSZXF1aXJlZDxIaWVyYXJjaGljYWxMYXlvdXRPcHRpb25zPikge1xuICAgIGNvbnN0IGxheW91dHM6IHsgYWJzRmlsZTogc3RyaW5nOyBoYXNFeHBvcnQ6IGJvb2xlYW4gfVtdID0gW107XG4gICAgbGV0IGRpciA9IHBhdGguZGlybmFtZShwYWdlUGF0aCk7XG5cbiAgICBjb25zdCBzdG9wRGlycyA9IG8uc3JjUm9vdHMubWFwKChyKSA9PiBwYXRoLnJlc29sdmUocikpO1xuXG4gICAgd2hpbGUgKHRydWUpIHtcbiAgICAgIGZvciAoY29uc3QgbmFtZSBvZiBvLmxheW91dEZpbGVzKSB7XG4gICAgICAgIGNvbnN0IGNhbmRpZGF0ZSA9IHBhdGguam9pbihkaXIsIG5hbWUpO1xuICAgICAgICAvLyB0aGlzIGVuc3VyZXMgd2UgZG9uJ3QgdHJ5IHRvIGluY2x1ZGUgbGF5b3V0cyB0aGF0IGRvbid0IGV4cG9ydCBhbnl0aGluZ1xuICAgICAgICBpZiAoZnMuZXhpc3RzU3luYyhjYW5kaWRhdGUpICYmIGZzLnN0YXRTeW5jKGNhbmRpZGF0ZSkuaXNGaWxlKCkpIHtcbiAgICAgICAgICBjb25zdCBoYXNFeHBvcnQgPSBmcy5yZWFkRmlsZVN5bmMoY2FuZGlkYXRlLCAndXRmLTgnKS5pbmNsdWRlcygnZXhwb3J0Jyk7XG4gICAgICAgICAgbGF5b3V0cy51bnNoaWZ0KHsgYWJzRmlsZTogY2FuZGlkYXRlLCBoYXNFeHBvcnQgfSk7XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICAgIGlmIChzdG9wRGlycy5pbmNsdWRlcyhkaXIpKSBicmVhaztcbiAgICAgIGNvbnN0IHBhcmVudCA9IHBhdGguZGlybmFtZShkaXIpO1xuICAgICAgaWYgKHBhcmVudCA9PT0gZGlyKSBicmVhazsgLy8gcmVhY2hlZCBmaWxlc3lzdGVtIHJvb3RcbiAgICAgIGRpciA9IHBhcmVudDtcbiAgICB9XG4gICAgcmV0dXJuIGxheW91dHM7XG4gIH1cbiAgLyoqXG4gICAqIEV4dHJhY3Qgcm91dGUgcGFyYW1ldGVycyBmcm9tIGEgZmlsZSBwYXRoLlxuICAgKiBGb3IgZXhhbXBsZSwgZnJvbSAnL3VzZXJzL1tpZF0vcG9zdHMvW3Bvc3RJZF0vcGFnZS50c3gnIGl0IGV4dHJhY3RzIFsnaWQnLCAncG9zdElkJ11cbiAgICogQWxzbyBoYW5kbGVzIHNwcmVhZCBwYXJhbWV0ZXJzIGxpa2UgJy9maWxlcy9bLi4ucGF0aF0vcGFnZS50c3gnIC0+IFsncGF0aCddXG4gICAqL1xuICBmdW5jdGlvbiBleHRyYWN0Um91dGVQYXJhbXMocGFnZVBhdGg6IHN0cmluZywgcGFyYW1QYXR0ZXJuOiBSZWdFeHApOiBzdHJpbmdbXSB7XG4gICAgY29uc3QgcmVsYXRpdmVQYXRoID0gbm9ybWFsaXplUGF0aChwYWdlUGF0aCk7XG4gICAgY29uc3QgcGFyYW1zOiBzdHJpbmdbXSA9IFtdO1xuICAgIGNvbnN0IG1hdGNoZXMgPSByZWxhdGl2ZVBhdGgubWF0Y2hBbGwobmV3IFJlZ0V4cChwYXJhbVBhdHRlcm4pKTtcblxuICAgIGZvciAoY29uc3QgbWF0Y2ggb2YgbWF0Y2hlcykge1xuICAgICAgLy8gbWF0Y2hbMV0gd2lsbCBiZSBcIi4uLlwiIGlmIGl0J3MgYSBzcHJlYWQgcGFyYW1ldGVyLCBvdGhlcndpc2UgdW5kZWZpbmVkXG4gICAgICAvLyBtYXRjaFsyXSB3aWxsIGJlIHRoZSBwYXJhbWV0ZXIgbmFtZVxuICAgICAgaWYgKG1hdGNoWzJdKSB7XG4gICAgICAgIHBhcmFtcy5wdXNoKG1hdGNoWzJdKTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICByZXR1cm4gcGFyYW1zO1xuICB9XG4gIC8qKlxuICAgKiBCdWlsZCB0aGUgd3JhcHBlciBtb2R1bGUgdGhhdCBuZXN0cyB0aGUgcm91dGUgcGFnZSBpbnNpZGUgYW55IG1hdGNoaW5nXG4gICAqIGxheW91dHMuIENhbGwgdGhpcyBmcm9tIHRoZSBgdHJhbnNmb3JtYCBob29rIGFuZCByZXR1cm4gaXRzIG91dHB1dCBkaXJlY3RseS5cbiAgICovXG4gIGZ1bmN0aW9uIGJ1aWxkV3JhcHBlcih0aGlzOiBQbHVnaW5Db250ZXh0LCBwYWdlUGF0aDogc3RyaW5nKTogc3RyaW5nIHtcbiAgICBjb25zdCBsYXlvdXRzID0gY29sbGVjdExheW91dHMocGFnZVBhdGgsIG9wdHMpO1xuXG4gICAgLy8gVGVsbCBWaXRlIHRvIHdhdGNoIHRoZXNlIGxheW91dCBmaWxlcyBmb3IgY2hhbmdlc1xuICAgIGZvciAoY29uc3QgbGF5b3V0IG9mIGxheW91dHMpIHtcbiAgICAgIHRoaXMuYWRkV2F0Y2hGaWxlKGxheW91dC5hYnNGaWxlKTtcbiAgICB9XG5cbiAgICAvLyByb3V0ZSBwYXJhbXMgbGlrZSBbaWRdIG9yIFsuLi5zbHVnXVxuICAgIGNvbnN0IHJvdXRlUGFyYW1zID0gZXh0cmFjdFJvdXRlUGFyYW1zKHBhZ2VQYXRoLCBERUZBVUxUX1BBUkFNX1BBVFRFUk4pO1xuICAgIGNvbnN0IGhhc1NwcmVhZFBhcmFtcyA9IC9cXFtcXC57M31bXlxcXV0rXFxdLy50ZXN0KG5vcm1hbGl6ZVBhdGgocGFnZVBhdGgpKTtcblxuICAgIC8qIC0tLS0tLS0tLS0gaW1wb3J0cyAtLS0tLS0tLS0tICovXG4gICAgY29uc3QgaW1wb3J0czogc3RyaW5nW10gPSBbXTtcbiAgICBjb25zdCBvcGVuaW5nOiBzdHJpbmdbXSA9IFtdO1xuICAgIGNvbnN0IGNsb3Npbmc6IHN0cmluZ1tdID0gW107XG5cbiAgICBsYXlvdXRzLmZvckVhY2goKHsgYWJzRmlsZSwgaGFzRXhwb3J0IH0sIGkpID0+IHtcbiAgICAgIGNvbnN0IHZhck5hbWUgPSBgTGF5b3V0JHtpfWA7XG4gICAgICBpbXBvcnRzLnB1c2goYGltcG9ydCAke3Zhck5hbWV9IGZyb20gJHtKU09OLnN0cmluZ2lmeShhYnNGaWxlKX07YCk7XG4gICAgICBpZiAoaGFzRXhwb3J0KSB7XG4gICAgICAgIG9wZW5pbmcucHVzaChgPCR7dmFyTmFtZX0+YCk7XG4gICAgICAgIGNsb3NpbmcudW5zaGlmdChgPC8ke3Zhck5hbWV9PmApO1xuICAgICAgfVxuICAgIH0pO1xuXG4gICAgLy8gaW1wb3J0IHRoZSBhY3R1YWwgcGFnZSB3aXRoIGEgZmxhZyB0byBza2lwIHJlLXdyYXBwaW5nXG4gICAgaW1wb3J0cy5wdXNoKGBpbXBvcnQgUGFnZSBmcm9tICR7SlNPTi5zdHJpbmdpZnkocGFnZVBhdGggKyBOT19MQVlPVVRfUVVFUlkpfTtgKTtcblxuICAgIGlmIChyb3V0ZVBhcmFtcy5sZW5ndGggPiAwKSB7XG4gICAgICBpbXBvcnRzLnB1c2goXG4gICAgICAgIGBpbXBvcnQgeyB1c2VQYXJhbXMke2hhc1NwcmVhZFBhcmFtcyA/ICcsIHVzZUxvY2F0aW9uJyA6ICcnfSB9IGZyb20gJ3JlYWN0LXJvdXRlci1kb20nO2BcbiAgICAgICk7XG4gICAgfVxuXG4gICAgLyogLS0tLS0tLS0tLSBtb2R1bGUgYm9keSAtLS0tLS0tLS0tICovXG4gICAgcmV0dXJuIGBcbiR7aW1wb3J0cy5qb2luKCdcXG4nKX1cblxuZXhwb3J0IGRlZmF1bHQgZnVuY3Rpb24gV3JhcHBlZFBhZ2UocHJvcHMpIHtcbiAgJHtyb3V0ZVBhcmFtcy5sZW5ndGggPiAwID8gJ2NvbnN0IHBhcmFtcyA9IHVzZVBhcmFtcygpOycgOiAnJ31cbiAgJHtoYXNTcHJlYWRQYXJhbXMgPyAnY29uc3QgbG9jYXRpb24gPSB1c2VMb2NhdGlvbigpOycgOiAnJ31cbiAgcmV0dXJuIChcbiAgICAke29wZW5pbmcuam9pbignXFxuICAgICcpfVxuICAgICAgPFBhZ2Ugey4uLnByb3BzfSR7XG4gICAgICAgIHJvdXRlUGFyYW1zLmxlbmd0aCA+IDBcbiAgICAgICAgICA/IHJvdXRlUGFyYW1zXG4gICAgICAgICAgICAgIC5tYXAoKHBhcmFtKSA9PlxuICAgICAgICAgICAgICAgIHBhZ2VQYXRoLmluY2x1ZGVzKGBbLi4uJHtwYXJhbX1dYClcbiAgICAgICAgICAgICAgICAgID8gLy8gY29sbGVjdCB0aGUgcmVzdCBvZiB0aGUgcGF0aCBmb3Igc3ByZWFkIHBhcmFtc1xuICAgICAgICAgICAgICAgICAgICBgJHtwYXJhbX09e2xvY2F0aW9uLnBhdGhuYW1lXG4gICAgICAgICAgICAgICAgICAgICAgLnNwbGl0KCcvJylcbiAgICAgICAgICAgICAgICAgICAgICAuc2xpY2UoXG4gICAgICAgICAgICAgICAgICAgICAgICBsb2NhdGlvbi5wYXRobmFtZVxuICAgICAgICAgICAgICAgICAgICAgICAgICAuc3BsaXQoJy8nKVxuICAgICAgICAgICAgICAgICAgICAgICAgICAuZmluZEluZGV4KEJvb2xlYW4pICsgMVxuICAgICAgICAgICAgICAgICAgICAgICl9YFxuICAgICAgICAgICAgICAgICAgOiBgJHtwYXJhbX09e3BhcmFtcy4ke3BhcmFtfX1gXG4gICAgICAgICAgICAgIClcbiAgICAgICAgICAgICAgLmpvaW4oJyAnKVxuICAgICAgICAgIDogJydcbiAgICAgIH0gLz5cbiAgICAke2Nsb3Npbmcuam9pbignXFxuICAgICcpfVxuICApO1xufVxuYDtcbiAgfVxufVxuIiwgImNvbnN0IF9fdml0ZV9pbmplY3RlZF9vcmlnaW5hbF9kaXJuYW1lID0gXCIvVXNlcnMvamFja2x1L0RvY3VtZW50cy90cnVraXEvdHJ1a2lxL2FwcHMvd2ViL3BsdWdpbnNcIjtjb25zdCBfX3ZpdGVfaW5qZWN0ZWRfb3JpZ2luYWxfZmlsZW5hbWUgPSBcIi9Vc2Vycy9qYWNrbHUvRG9jdW1lbnRzL3RydWtpcS90cnVraXEvYXBwcy93ZWIvcGx1Z2lucy9sb2FkRm9udHNGcm9tVGFpbHdpbmRTb3VyY2UudHNcIjtjb25zdCBfX3ZpdGVfaW5qZWN0ZWRfb3JpZ2luYWxfaW1wb3J0X21ldGFfdXJsID0gXCJmaWxlOi8vL1VzZXJzL2phY2tsdS9Eb2N1bWVudHMvdHJ1a2lxL3RydWtpcS9hcHBzL3dlYi9wbHVnaW5zL2xvYWRGb250c0Zyb21UYWlsd2luZFNvdXJjZS50c1wiO2ltcG9ydCB7IGtlYmFiQ2FzZSwgc3RhcnRDYXNlLCB0b0xvd2VyIH0gZnJvbSAnbG9kYXNoLWVzJztcbmltcG9ydCB0eXBlIHsgSHRtbFRhZ0Rlc2NyaXB0b3IsIFBsdWdpbk9wdGlvbiB9IGZyb20gJ3ZpdGUnO1xuaW1wb3J0IGZzIGZyb20gJ25vZGU6ZnMnO1xuaW1wb3J0IGZnIGZyb20gJ2Zhc3QtZ2xvYic7XG5cbmNvbnN0IEdPT0dMRV9GT05UUyA9IG5ldyBNYXA8c3RyaW5nLCBzdHJpbmc+KFxuICBbXG4gICAgJ0FCZWVaZWUnLFxuICAgICdBRExhTSBEaXNwbGF5JyxcbiAgICAnQVIgT25lIFNhbnMnLFxuICAgICdBYmVsJyxcbiAgICAnQWJoYXlhIExpYnJlJyxcbiAgICAnQWJvcmV0bycsXG4gICAgJ0FicmlsIEZhdGZhY2UnLFxuICAgICdBYnlzc2luaWNhIFNJTCcsXG4gICAgJ0FjbG9uaWNhJyxcbiAgICAnQWNtZScsXG4gICAgJ0FjdG9yJyxcbiAgICAnQWRhbWluYScsXG4gICAgJ0FkdmVudCBQcm8nLFxuICAgICdBZ2JhbHVtbycsXG4gICAgJ0FnZGFzaW1hJyxcbiAgICAnQWd1YWZpbmEgU2NyaXB0JyxcbiAgICAnQWthdGFiJyxcbiAgICAnQWtheWEgS2FuYWRha2EnLFxuICAgICdBa2F5YSBUZWxpdmlnYWxhJyxcbiAgICAnQWtyb25pbScsXG4gICAgJ0Frc2hhcicsXG4gICAgJ0FsYWRpbicsXG4gICAgJ0FsYXRhJyxcbiAgICAnQWxhdHNpJyxcbiAgICAnQWxiZXJ0IFNhbnMnLFxuICAgICdBbGRyaWNoJyxcbiAgICAnQWxlZicsXG4gICAgJ0FsZWdyZXlhJyxcbiAgICAnQWxlZ3JleWEgU0MnLFxuICAgICdBbGVncmV5YSBTYW5zJyxcbiAgICAnQWxlZ3JleWEgU2FucyBTQycsXG4gICAgJ0FsZW8nLFxuICAgICdBbGV4IEJydXNoJyxcbiAgICAnQWxleGFuZHJpYScsXG4gICAgJ0FsZmEgU2xhYiBPbmUnLFxuICAgICdBbGljZScsXG4gICAgJ0FsaWtlJyxcbiAgICAnQWxpa2UgQW5ndWxhcicsXG4gICAgJ0Fsa2FsYW1pJyxcbiAgICAnQWxrYXRyYScsXG4gICAgJ0FsbGFuJyxcbiAgICAnQWxsZXJ0YScsXG4gICAgJ0FsbGVydGEgU3RlbmNpbCcsXG4gICAgJ0FsbGlzb24nLFxuICAgICdBbGx1cmEnLFxuICAgICdBbG1hcmFpJyxcbiAgICAnQWxtZW5kcmEnLFxuICAgICdBbG1lbmRyYSBEaXNwbGF5JyxcbiAgICAnQWxtZW5kcmEgU0MnLFxuICAgICdBbHVtbmkgU2FucycsXG4gICAgJ0FsdW1uaSBTYW5zIENvbGxlZ2lhdGUgT25lJyxcbiAgICAnQWx1bW5pIFNhbnMgSW5saW5lIE9uZScsXG4gICAgJ0FsdW1uaSBTYW5zIFBpbnN0cmlwZScsXG4gICAgJ0FtYXJhbnRlJyxcbiAgICAnQW1hcmFudGgnLFxuICAgICdBbWF0aWMgU0MnLFxuICAgICdBbWV0aHlzdGEnLFxuICAgICdBbWlrbycsXG4gICAgJ0FtaXJpJyxcbiAgICAnQW1pcmkgUXVyYW4nLFxuICAgICdBbWl0YScsXG4gICAgJ0FuYWhlaW0nLFxuICAgICdBbmRhZGEgUHJvJyxcbiAgICAnQW5kaWthJyxcbiAgICAnQW5layBCYW5nbGEnLFxuICAgICdBbmVrIERldmFuYWdhcmknLFxuICAgICdBbmVrIEd1amFyYXRpJyxcbiAgICAnQW5layBHdXJtdWtoaScsXG4gICAgJ0FuZWsgS2FubmFkYScsXG4gICAgJ0FuZWsgTGF0aW4nLFxuICAgICdBbmVrIE1hbGF5YWxhbScsXG4gICAgJ0FuZWsgT2RpYScsXG4gICAgJ0FuZWsgVGFtaWwnLFxuICAgICdBbmVrIFRlbHVndScsXG4gICAgJ0FuZ2tvcicsXG4gICAgJ0FubmllIFVzZSBZb3VyIFRlbGVzY29wZScsXG4gICAgJ0Fub255bW91cyBQcm8nLFxuICAgICdBbnRpYycsXG4gICAgJ0FudGljIERpZG9uZScsXG4gICAgJ0FudGljIFNsYWInLFxuICAgICdBbnRvbicsXG4gICAgJ0FudG9uaW8nLFxuICAgICdBbnVwaGFuJyxcbiAgICAnQW55Ym9keScsXG4gICAgJ0FvYm9zaGkgT25lJyxcbiAgICAnQXJhcGV5JyxcbiAgICAnQXJidXR1cycsXG4gICAgJ0FyYnV0dXMgU2xhYicsXG4gICAgJ0FyY2hpdGVjdHMgRGF1Z2h0ZXInLFxuICAgICdBcmNoaXZvJyxcbiAgICAnQXJjaGl2byBCbGFjaycsXG4gICAgJ0FyY2hpdm8gTmFycm93JyxcbiAgICAnQXJlIFlvdSBTZXJpb3VzJyxcbiAgICAnQXJlZiBSdXFhYScsXG4gICAgJ0FyZWYgUnVxYWEgSW5rJyxcbiAgICAnQXJpbWEnLFxuICAgICdBcmltbycsXG4gICAgJ0FyaXpvbmlhJyxcbiAgICAnQXJtYXRhJyxcbiAgICAnQXJzZW5hbCcsXG4gICAgJ0FydGlmaWthJyxcbiAgICAnQXJ2bycsXG4gICAgJ0FyeWEnLFxuICAgICdBc2FwJyxcbiAgICAnQXNhcCBDb25kZW5zZWQnLFxuICAgICdBc2FyJyxcbiAgICAnQXNzZXQnLFxuICAgICdBc3Npc3RhbnQnLFxuICAgICdBc3Rsb2NoJyxcbiAgICAnQXN1bCcsXG4gICAgJ0F0aGl0aScsXG4gICAgJ0F0a2luc29uIEh5cGVybGVnaWJsZScsXG4gICAgJ0F0bWEnLFxuICAgICdBdG9taWMgQWdlJyxcbiAgICAnQXVicmV5JyxcbiAgICAnQXVkaW93aWRlJyxcbiAgICAnQXV0b3VyIE9uZScsXG4gICAgJ0F2ZXJhZ2UnLFxuICAgICdBdmVyYWdlIFNhbnMnLFxuICAgICdBdmVyaWEgR3J1ZXNhIExpYnJlJyxcbiAgICAnQXZlcmlhIExpYnJlJyxcbiAgICAnQXZlcmlhIFNhbnMgTGlicmUnLFxuICAgICdBdmVyaWEgU2VyaWYgTGlicmUnLFxuICAgICdBemVyZXQgTW9ubycsXG4gICAgJ0I2MTInLFxuICAgICdCNjEyIE1vbm8nLFxuICAgICdCSVogVURHb3RoaWMnLFxuICAgICdCSVogVURNaW5jaG8nLFxuICAgICdCSVogVURQR290aGljJyxcbiAgICAnQklaIFVEUE1pbmNobycsXG4gICAgJ0JhYnlsb25pY2EnLFxuICAgICdCYWNhc2ltZSBBbnRpcXVlJyxcbiAgICAnQmFkIFNjcmlwdCcsXG4gICAgJ0JhZ2VsIEZhdCBPbmUnLFxuICAgICdCYWhpYW5hJyxcbiAgICAnQmFoaWFuaXRhJyxcbiAgICAnQmFpIEphbWp1cmVlJyxcbiAgICAnQmFrYmFrIE9uZScsXG4gICAgJ0JhbGxldCcsXG4gICAgJ0JhbG9vIDInLFxuICAgICdCYWxvbyBCaGFpIDInLFxuICAgICdCYWxvbyBCaGFpamFhbiAyJyxcbiAgICAnQmFsb28gQmhhaW5hIDInLFxuICAgICdCYWxvbyBDaGV0dGFuIDInLFxuICAgICdCYWxvbyBEYSAyJyxcbiAgICAnQmFsb28gUGFhamkgMicsXG4gICAgJ0JhbG9vIFRhbW1hIDInLFxuICAgICdCYWxvbyBUYW1tdWR1IDInLFxuICAgICdCYWxvbyBUaGFtYmkgMicsXG4gICAgJ0JhbHNhbWlxIFNhbnMnLFxuICAgICdCYWx0aGF6YXInLFxuICAgICdCYW5nZXJzJyxcbiAgICAnQmFybG93JyxcbiAgICAnQmFybG93IENvbmRlbnNlZCcsXG4gICAgJ0JhcmxvdyBTZW1pIENvbmRlbnNlZCcsXG4gICAgJ0JhcnJpZWNpdG8nLFxuICAgICdCYXJyaW8nLFxuICAgICdCYXNpYycsXG4gICAgJ0Jhc2tlcnZ2aWxsZScsXG4gICAgJ0JhdHRhbWJhbmcnLFxuICAgICdCYXVtYW5zJyxcbiAgICAnQmF5b24nLFxuICAgICdCZSBWaWV0bmFtIFBybycsXG4gICAgJ0JlYXUgUml2YWdlJyxcbiAgICAnQmViYXMgTmV1ZScsXG4gICAgJ0JlbGFub3NpbWEnLFxuICAgICdCZWxncmFubycsXG4gICAgJ0JlbGxlZmFpcicsXG4gICAgJ0JlbGxlemEnLFxuICAgICdCZWxsb3RhJyxcbiAgICAnQmVsbG90YSBUZXh0JyxcbiAgICAnQmVuY2hOaW5lJyxcbiAgICAnQmVubmUnLFxuICAgICdCZW50aGFtJyxcbiAgICAnQmVya3NoaXJlIFN3YXNoJyxcbiAgICAnQmVzbGV5JyxcbiAgICAnQmV0aCBFbGxlbicsXG4gICAgJ0JldmFuJyxcbiAgICAnQmh1VHVrYSBFeHBhbmRlZCBPbmUnLFxuICAgICdCaWcgU2hvdWxkZXJzIERpc3BsYXknLFxuICAgICdCaWcgU2hvdWxkZXJzIElubGluZSBEaXNwbGF5JyxcbiAgICAnQmlnIFNob3VsZGVycyBJbmxpbmUgVGV4dCcsXG4gICAgJ0JpZyBTaG91bGRlcnMgU3RlbmNpbCBEaXNwbGF5JyxcbiAgICAnQmlnIFNob3VsZGVycyBTdGVuY2lsIFRleHQnLFxuICAgICdCaWcgU2hvdWxkZXJzIFRleHQnLFxuICAgICdCaWdlbG93IFJ1bGVzJyxcbiAgICAnQmlnc2hvdCBPbmUnLFxuICAgICdCaWxibycsXG4gICAgJ0JpbGJvIFN3YXNoIENhcHMnLFxuICAgICdCaW9SaHltZScsXG4gICAgJ0Jpb1JoeW1lIEV4cGFuZGVkJyxcbiAgICAnQmlydGhzdG9uZScsXG4gICAgJ0JpcnRoc3RvbmUgQm91bmNlJyxcbiAgICAnQmlyeWFuaScsXG4gICAgJ0JpdHRlcicsXG4gICAgJ0JsYWNrIEFuZCBXaGl0ZSBQaWN0dXJlJyxcbiAgICAnQmxhY2sgSGFuIFNhbnMnLFxuICAgICdCbGFjayBPcHMgT25lJyxcbiAgICAnQmxha2EnLFxuICAgICdCbGFrYSBIb2xsb3cnLFxuICAgICdCbGFrYSBJbmsnLFxuICAgICdCbGlua2VyJyxcbiAgICAnQm9kb25pIE1vZGEnLFxuICAgICdCb2tvcicsXG4gICAgJ0JvbmEgTm92YScsXG4gICAgJ0JvbmJvbicsXG4gICAgJ0JvbmhldXIgUm95YWxlJyxcbiAgICAnQm9vZ2Fsb28nLFxuICAgICdCb3JlbCcsXG4gICAgJ0Jvd2xieSBPbmUnLFxuICAgICdCb3dsYnkgT25lIFNDJyxcbiAgICAnQnJhYWggT25lJyxcbiAgICAnQnJhd2xlcicsXG4gICAgJ0JyZWUgU2VyaWYnLFxuICAgICdCcmljb2xhZ2UgR3JvdGVzcXVlJyxcbiAgICAnQnJ1bm8gQWNlJyxcbiAgICAnQnJ1bm8gQWNlIFNDJyxcbiAgICAnQnJ5Z2FkYSAxOTE4JyxcbiAgICAnQnViYmxlZ3VtIFNhbnMnLFxuICAgICdCdWJibGVyIE9uZScsXG4gICAgJ0J1ZGEnLFxuICAgICdCdWVuYXJkJyxcbiAgICAnQnVuZ2VlJyxcbiAgICAnQnVuZ2VlIEhhaXJsaW5lJyxcbiAgICAnQnVuZ2VlIElubGluZScsXG4gICAgJ0J1bmdlZSBPdXRsaW5lJyxcbiAgICAnQnVuZ2VlIFNoYWRlJyxcbiAgICAnQnVuZ2VlIFNwaWNlJyxcbiAgICAnQnV0Y2hlcm1hbicsXG4gICAgJ0J1dHRlcmZseSBLaWRzJyxcbiAgICAnQ2FiaW4nLFxuICAgICdDYWJpbiBDb25kZW5zZWQnLFxuICAgICdDYWJpbiBTa2V0Y2gnLFxuICAgICdDYWVzYXIgRHJlc3NpbmcnLFxuICAgICdDYWdsaW9zdHJvJyxcbiAgICAnQ2Fpcm8nLFxuICAgICdDYWlybyBQbGF5JyxcbiAgICAnQ2FsYWRlYScsXG4gICAgJ0NhbGlzdG9nYScsXG4gICAgJ0NhbGxpZ3JhZmZpdHRpJyxcbiAgICAnQ2FtYmF5JyxcbiAgICAnQ2FtYm8nLFxuICAgICdDYW5kYWwnLFxuICAgICdDYW50YXJlbGwnLFxuICAgICdDYW50YXRhIE9uZScsXG4gICAgJ0NhbnRvcmEgT25lJyxcbiAgICAnQ2FwcmFzaW1vJyxcbiAgICAnQ2FwcmlvbGEnLFxuICAgICdDYXJhbWVsJyxcbiAgICAnQ2FyYXR0ZXJlJyxcbiAgICAnQ2FyZG8nLFxuICAgICdDYXJsaXRvJyxcbiAgICAnQ2FybWUnLFxuICAgICdDYXJyb2lzIEdvdGhpYycsXG4gICAgJ0NhcnJvaXMgR290aGljIFNDJyxcbiAgICAnQ2FydGVyIE9uZScsXG4gICAgJ0Nhc3Rvcm8nLFxuICAgICdDYXN0b3JvIFRpdGxpbmcnLFxuICAgICdDYXRhbWFyYW4nLFxuICAgICdDYXVkZXgnLFxuICAgICdDYXZlYXQnLFxuICAgICdDYXZlYXQgQnJ1c2gnLFxuICAgICdDZWRhcnZpbGxlIEN1cnNpdmUnLFxuICAgICdDZXZpY2hlIE9uZScsXG4gICAgJ0NoYWtyYSBQZXRjaCcsXG4gICAgJ0NoYW5nYScsXG4gICAgJ0NoYW5nYSBPbmUnLFxuICAgICdDaGFuZ28nLFxuICAgICdDaGFyaXMgU0lMJyxcbiAgICAnQ2hhcm0nLFxuICAgICdDaGFybW9ubWFuJyxcbiAgICAnQ2hhdGh1cmEnLFxuICAgICdDaGF1IFBoaWxvbWVuZSBPbmUnLFxuICAgICdDaGVsYSBPbmUnLFxuICAgICdDaGVsc2VhIE1hcmtldCcsXG4gICAgJ0NoZW5sYScsXG4gICAgJ0NoZXJpc2gnLFxuICAgICdDaGVycnkgQm9tYiBPbmUnLFxuICAgICdDaGVycnkgQ3JlYW0gU29kYScsXG4gICAgJ0NoZXJyeSBTd2FzaCcsXG4gICAgJ0NoZXd5JyxcbiAgICAnQ2hpY2xlJyxcbiAgICAnQ2hpbGFua2EnLFxuICAgICdDaGl2bycsXG4gICAgJ0NoaXZvIE1vbm8nLFxuICAgICdDaG9rb2t1dGFpJyxcbiAgICAnQ2hvbmJ1cmknLFxuICAgICdDaW56ZWwnLFxuICAgICdDaW56ZWwgRGVjb3JhdGl2ZScsXG4gICAgJ0NsaWNrZXIgU2NyaXB0JyxcbiAgICAnQ2xpbWF0ZSBDcmlzaXMnLFxuICAgICdDb2RhJyxcbiAgICAnQ29keXN0YXInLFxuICAgICdDb2lueScsXG4gICAgJ0NvbWJvJyxcbiAgICAnQ29tZm9ydGFhJyxcbiAgICAnQ29tZm9ydGVyJyxcbiAgICAnQ29tZm9ydGVyIEJydXNoJyxcbiAgICAnQ29taWMgTmV1ZScsXG4gICAgJ0NvbWluZyBTb29uJyxcbiAgICAnQ29tbWUnLFxuICAgICdDb21taXNzaW9uZXInLFxuICAgICdDb25jZXJ0IE9uZScsXG4gICAgJ0NvbmRpbWVudCcsXG4gICAgJ0NvbnRlbnQnLFxuICAgICdDb250cmFpbCBPbmUnLFxuICAgICdDb252ZXJnZW5jZScsXG4gICAgJ0Nvb2tpZScsXG4gICAgJ0NvcHNlJyxcbiAgICAnQ29yYmVuJyxcbiAgICAnQ29yaW50aGlhJyxcbiAgICAnQ29ybW9yYW50JyxcbiAgICAnQ29ybW9yYW50IEdhcmFtb25kJyxcbiAgICAnQ29ybW9yYW50IEluZmFudCcsXG4gICAgJ0Nvcm1vcmFudCBTQycsXG4gICAgJ0Nvcm1vcmFudCBVbmljYXNlJyxcbiAgICAnQ29ybW9yYW50IFVwcmlnaHQnLFxuICAgICdDb3VyZ2V0dGUnLFxuICAgICdDb3VyaWVyIFByaW1lJyxcbiAgICAnQ291c2luZScsXG4gICAgJ0NvdXN0YXJkJyxcbiAgICAnQ292ZXJlZCBCeSBZb3VyIEdyYWNlJyxcbiAgICAnQ3JhZnR5IEdpcmxzJyxcbiAgICAnQ3JlZXBzdGVyJyxcbiAgICAnQ3JldGUgUm91bmQnLFxuICAgICdDcmltc29uIFBybycsXG4gICAgJ0NyaW1zb24gVGV4dCcsXG4gICAgJ0Nyb2lzc2FudCBPbmUnLFxuICAgICdDcnVzaGVkJyxcbiAgICAnQ3VwcnVtJyxcbiAgICAnQ3V0ZSBGb250JyxcbiAgICAnQ3V0aXZlJyxcbiAgICAnQ3V0aXZlIE1vbm8nLFxuICAgICdETSBNb25vJyxcbiAgICAnRE0gU2FucycsXG4gICAgJ0RNIFNlcmlmIERpc3BsYXknLFxuICAgICdETSBTZXJpZiBUZXh0JyxcbiAgICAnRGFpIEJhbm5hIFNJTCcsXG4gICAgJ0RhbWlvbicsXG4gICAgJ0RhbmNpbmcgU2NyaXB0JyxcbiAgICAnRGFuZ3JlaycsXG4gICAgJ0RhcmtlciBHcm90ZXNxdWUnLFxuICAgICdEYXJ1bWFkcm9wIE9uZScsXG4gICAgJ0RhdmlkIExpYnJlJyxcbiAgICAnRGF3bmluZyBvZiBhIE5ldyBEYXknLFxuICAgICdEYXlzIE9uZScsXG4gICAgJ0Rla2tvJyxcbiAgICAnRGVsYSBHb3RoaWMgT25lJyxcbiAgICAnRGVsaWNpb3VzIEhhbmRyYXduJyxcbiAgICAnRGVsaXVzJyxcbiAgICAnRGVsaXVzIFN3YXNoIENhcHMnLFxuICAgICdEZWxpdXMgVW5pY2FzZScsXG4gICAgJ0RlbGxhIFJlc3BpcmEnLFxuICAgICdEZW5rIE9uZScsXG4gICAgJ0Rldm9uc2hpcmUnLFxuICAgICdEaHVyamF0aScsXG4gICAgJ0RpZGFjdCBHb3RoaWMnLFxuICAgICdEaXBoeWxsZWlhJyxcbiAgICAnRGlwbG9tYXRhJyxcbiAgICAnRGlwbG9tYXRhIFNDJyxcbiAgICAnRG8gSHllb24nLFxuICAgICdEb2tkbycsXG4gICAgJ0RvbWluZScsXG4gICAgJ0RvbmVnYWwgT25lJyxcbiAgICAnRG9uZ2xlJyxcbiAgICAnRG9wcGlvIE9uZScsXG4gICAgJ0RvcnNhJyxcbiAgICAnRG9zaXMnLFxuICAgICdEb3RHb3RoaWMxNicsXG4gICAgJ0RyIFN1Z2l5YW1hJyxcbiAgICAnRHVydSBTYW5zJyxcbiAgICAnRHluYVB1ZmYnLFxuICAgICdEeW5hbGlnaHQnLFxuICAgICdFQiBHYXJhbW9uZCcsXG4gICAgJ0VhZ2xlIExha2UnLFxuICAgICdFYXN0IFNlYSBEb2tkbycsXG4gICAgJ0VhdGVyJyxcbiAgICAnRWNvbm9taWNhJyxcbiAgICAnRWN6YXInLFxuICAgICdFZHUgTlNXIEFDVCBGb3VuZGF0aW9uJyxcbiAgICAnRWR1IFFMRCBCZWdpbm5lcicsXG4gICAgJ0VkdSBTQSBCZWdpbm5lcicsXG4gICAgJ0VkdSBUQVMgQmVnaW5uZXInLFxuICAgICdFZHUgVklDIFdBIE5UIEJlZ2lubmVyJyxcbiAgICAnRWwgTWVzc2lyaScsXG4gICAgJ0VsZWN0cm9saXplJyxcbiAgICAnRWxzaWUnLFxuICAgICdFbHNpZSBTd2FzaCBDYXBzJyxcbiAgICAnRW1ibGVtYSBPbmUnLFxuICAgICdFbWlseXMgQ2FuZHknLFxuICAgICdFbmNvZGUgU2FucycsXG4gICAgJ0VuY29kZSBTYW5zIENvbmRlbnNlZCcsXG4gICAgJ0VuY29kZSBTYW5zIEV4cGFuZGVkJyxcbiAgICAnRW5jb2RlIFNhbnMgU0MnLFxuICAgICdFbmNvZGUgU2FucyBTZW1pIENvbmRlbnNlZCcsXG4gICAgJ0VuY29kZSBTYW5zIFNlbWkgRXhwYW5kZWQnLFxuICAgICdFbmdhZ2VtZW50JyxcbiAgICAnRW5nbGViZXJ0JyxcbiAgICAnRW5yaXF1ZXRhJyxcbiAgICAnRXBoZXNpcycsXG4gICAgJ0VwaWxvZ3VlJyxcbiAgICAnRXJpY2EgT25lJyxcbiAgICAnRXN0ZWJhbicsXG4gICAgJ0VzdG9uaWEnLFxuICAgICdFdXBob3JpYSBTY3JpcHQnLFxuICAgICdFd2VydCcsXG4gICAgJ0V4bycsXG4gICAgJ0V4byAyJyxcbiAgICAnRXhwbGV0dXMgU2FucycsXG4gICAgJ0V4cGxvcmEnLFxuICAgICdGYWhrd2FuZycsXG4gICAgJ0ZhbWlsamVuIEdyb3Rlc2snLFxuICAgICdGYW53b29kIFRleHQnLFxuICAgICdGYXJybycsXG4gICAgJ0ZhcnNhbicsXG4gICAgJ0Zhc2NpbmF0ZScsXG4gICAgJ0Zhc2NpbmF0ZSBJbmxpbmUnLFxuICAgICdGYXN0ZXIgT25lJyxcbiAgICAnRmFzdGhhbmQnLFxuICAgICdGYXVuYSBPbmUnLFxuICAgICdGYXVzdGluYScsXG4gICAgJ0ZlZGVyYW50JyxcbiAgICAnRmVkZXJvJyxcbiAgICAnRmVsaXBhJyxcbiAgICAnRmVuaXgnLFxuICAgICdGZXN0aXZlJyxcbiAgICAnRmlndHJlZScsXG4gICAgJ0ZpbmdlciBQYWludCcsXG4gICAgJ0ZpbmxhbmRpY2EnLFxuICAgICdGaXJhIENvZGUnLFxuICAgICdGaXJhIE1vbm8nLFxuICAgICdGaXJhIFNhbnMnLFxuICAgICdGaXJhIFNhbnMgQ29uZGVuc2VkJyxcbiAgICAnRmlyYSBTYW5zIEV4dHJhIENvbmRlbnNlZCcsXG4gICAgJ0ZqYWxsYSBPbmUnLFxuICAgICdGam9yZCBPbmUnLFxuICAgICdGbGFtZW5jbycsXG4gICAgJ0ZsYXZvcnMnLFxuICAgICdGbGV1ciBEZSBMZWFoJyxcbiAgICAnRmxvdyBCbG9jaycsXG4gICAgJ0Zsb3cgQ2lyY3VsYXInLFxuICAgICdGbG93IFJvdW5kZWQnLFxuICAgICdGb2xkaXQnLFxuICAgICdGb25kYW1lbnRvJyxcbiAgICAnRm9udGRpbmVyIFN3YW5reScsXG4gICAgJ0ZvcnVtJyxcbiAgICAnRnJhZ21lbnQgTW9ubycsXG4gICAgJ0ZyYW5jb2lzIE9uZScsXG4gICAgJ0ZyYW5rIFJ1aGwgTGlicmUnLFxuICAgICdGcmF1bmNlcycsXG4gICAgJ0ZyZWNrbGUgRmFjZScsXG4gICAgJ0ZyZWRlcmlja2EgdGhlIEdyZWF0JyxcbiAgICAnRnJlZG9rYScsXG4gICAgJ0ZyZWVoYW5kJyxcbiAgICAnRnJlc2NhJyxcbiAgICAnRnJpam9sZScsXG4gICAgJ0ZydWt0dXInLFxuICAgICdGdWdheiBPbmUnLFxuICAgICdGdWdnbGVzJyxcbiAgICAnRnV6enkgQnViYmxlcycsXG4gICAgJ0dGUyBEaWRvdCcsXG4gICAgJ0dGUyBOZW9oZWxsZW5pYycsXG4gICAgJ0dhYmFyaXRvJyxcbiAgICAnR2FicmllbGEnLFxuICAgICdHYWVndScsXG4gICAgJ0dhZmF0YScsXG4gICAgJ0dhanJhaiBPbmUnLFxuICAgICdHYWxhZGEnLFxuICAgICdHYWxkZWFubycsXG4gICAgJ0dhbGluZG8nLFxuICAgICdHYW1qYSBGbG93ZXInLFxuICAgICdHYW50YXJpJyxcbiAgICAnR2Fzb2VrIE9uZScsXG4gICAgJ0dheWF0aHJpJyxcbiAgICAnR2VsYXNpbycsXG4gICAgJ0dlbXVudSBMaWJyZScsXG4gICAgJ0dlbm9zJyxcbiAgICAnR2VudGl1bSBCb29rIFBsdXMnLFxuICAgICdHZW50aXVtIFBsdXMnLFxuICAgICdHZW8nLFxuICAgICdHZW9sb2dpY2EnLFxuICAgICdHZW9yYW1hJyxcbiAgICAnR2Vvc3RhcicsXG4gICAgJ0dlb3N0YXIgRmlsbCcsXG4gICAgJ0dlcm1hbmlhIE9uZScsXG4gICAgJ0dpZGVvbiBSb21hbicsXG4gICAgJ0dpZHVndScsXG4gICAgJ0dpbGRhIERpc3BsYXknLFxuICAgICdHaXJhc3NvbCcsXG4gICAgJ0dpdmUgWW91IEdsb3J5JyxcbiAgICAnR2xhc3MgQW50aXF1YScsXG4gICAgJ0dsZWdvbycsXG4gICAgJ0dsb29jaycsXG4gICAgJ0dsb3JpYSBIYWxsZWx1amFoJyxcbiAgICAnR2xvcnknLFxuICAgICdHbHV0ZW4nLFxuICAgICdHb2JsaW4gT25lJyxcbiAgICAnR29jaGkgSGFuZCcsXG4gICAgJ0dvbGRtYW4nLFxuICAgICdHb2xvcyBUZXh0JyxcbiAgICAnR29yZGl0YXMnLFxuICAgICdHb3RoaWMgQTEnLFxuICAgICdHb3R1JyxcbiAgICAnR291ZHkgQm9va2xldHRlciAxOTExJyxcbiAgICAnR293dW4gQmF0YW5nJyxcbiAgICAnR293dW4gRG9kdW0nLFxuICAgICdHcmFkdWF0ZScsXG4gICAgJ0dyYW5kIEhvdGVsJyxcbiAgICAnR3JhbmRpZmxvcmEgT25lJyxcbiAgICAnR3JhbmRzdGFuZGVyJyxcbiAgICAnR3JhcGUgTnV0cycsXG4gICAgJ0dyYXZpdGFzIE9uZScsXG4gICAgJ0dyZWF0IFZpYmVzJyxcbiAgICAnR3JlY2hlbiBGdWVtZW4nLFxuICAgICdHcmVuemUnLFxuICAgICdHcmVuemUgR290aXNjaCcsXG4gICAgJ0dyZXkgUW8nLFxuICAgICdHcmlmZnknLFxuICAgICdHcnVwcG8nLFxuICAgICdHdWRlYScsXG4gICAgJ0d1Z2knLFxuICAgICdHdWx6YXInLFxuICAgICdHdXB0ZXInLFxuICAgICdHdXJhamFkYScsXG4gICAgJ0d3ZW5kb2x5bicsXG4gICAgJ0hhYmliaScsXG4gICAgJ0hhY2hpIE1hcnUgUG9wJyxcbiAgICAnSGFobWxldCcsXG4gICAgJ0hhbGFudCcsXG4gICAgJ0hhbW1lcnNtaXRoIE9uZScsXG4gICAgJ0hhbmFsZWknLFxuICAgICdIYW5hbGVpIEZpbGwnLFxuICAgICdIYW5kamV0JyxcbiAgICAnSGFuZGxlZScsXG4gICAgJ0hhbmtlbiBHcm90ZXNrJyxcbiAgICAnSGFudW1hbicsXG4gICAgJ0hhcHB5IE1vbmtleScsXG4gICAgJ0hhcm1hdHRhbicsXG4gICAgJ0hlYWRsYW5kIE9uZScsXG4gICAgJ0hlZWJvJyxcbiAgICAnSGVubnkgUGVubnknLFxuICAgICdIZXB0YSBTbGFiJyxcbiAgICAnSGVyciBWb24gTXVlbGxlcmhvZmYnLFxuICAgICdIaSBNZWxvZHknLFxuICAgICdIaW5hIE1pbmNobycsXG4gICAgJ0hpbmQnLFxuICAgICdIaW5kIEd1bnR1cicsXG4gICAgJ0hpbmQgTWFkdXJhaScsXG4gICAgJ0hpbmQgU2lsaWd1cmknLFxuICAgICdIaW5kIFZhZG9kYXJhJyxcbiAgICAnSG9sdHdvb2QgT25lIFNDJyxcbiAgICAnSG9tZW1hZGUgQXBwbGUnLFxuICAgICdIb21lbmFqZScsXG4gICAgJ0h1YmJhbGxpJyxcbiAgICAnSHVycmljYW5lJyxcbiAgICAnSUJNIFBsZXggTW9ubycsXG4gICAgJ0lCTSBQbGV4IFNhbnMnLFxuICAgICdJQk0gUGxleCBTYW5zIEFyYWJpYycsXG4gICAgJ0lCTSBQbGV4IFNhbnMgQ29uZGVuc2VkJyxcbiAgICAnSUJNIFBsZXggU2FucyBEZXZhbmFnYXJpJyxcbiAgICAnSUJNIFBsZXggU2FucyBIZWJyZXcnLFxuICAgICdJQk0gUGxleCBTYW5zIEpQJyxcbiAgICAnSUJNIFBsZXggU2FucyBLUicsXG4gICAgJ0lCTSBQbGV4IFNhbnMgVGhhaScsXG4gICAgJ0lCTSBQbGV4IFNhbnMgVGhhaSBMb29wZWQnLFxuICAgICdJQk0gUGxleCBTZXJpZicsXG4gICAgJ0lNIEZlbGwgRFcgUGljYScsXG4gICAgJ0lNIEZlbGwgRFcgUGljYSBTQycsXG4gICAgJ0lNIEZlbGwgRG91YmxlIFBpY2EnLFxuICAgICdJTSBGZWxsIERvdWJsZSBQaWNhIFNDJyxcbiAgICAnSU0gRmVsbCBFbmdsaXNoJyxcbiAgICAnSU0gRmVsbCBFbmdsaXNoIFNDJyxcbiAgICAnSU0gRmVsbCBGcmVuY2ggQ2Fub24nLFxuICAgICdJTSBGZWxsIEZyZW5jaCBDYW5vbiBTQycsXG4gICAgJ0lNIEZlbGwgR3JlYXQgUHJpbWVyJyxcbiAgICAnSU0gRmVsbCBHcmVhdCBQcmltZXIgU0MnLFxuICAgICdJYmFycmEgUmVhbCBOb3ZhJyxcbiAgICAnSWNlYmVyZycsXG4gICAgJ0ljZWxhbmQnLFxuICAgICdJbWJ1ZScsXG4gICAgJ0ltcGVyaWFsIFNjcmlwdCcsXG4gICAgJ0ltcHJpbWEnLFxuICAgICdJbmNsdXNpdmUgU2FucycsXG4gICAgJ0luY29uc29sYXRhJyxcbiAgICAnSW5kZXInLFxuICAgICdJbmRpZSBGbG93ZXInLFxuICAgICdJbmdyaWQgRGFybGluZycsXG4gICAgJ0luaWthJyxcbiAgICAnSW5rbnV0IEFudGlxdWEnLFxuICAgICdJbnJpYSBTYW5zJyxcbiAgICAnSW5yaWEgU2VyaWYnLFxuICAgICdJbnNwaXJhdGlvbicsXG4gICAgJ0luc3RydW1lbnQgU2FucycsXG4gICAgJ0luc3RydW1lbnQgU2VyaWYnLFxuICAgICdJbnRlcicsXG4gICAgJ0ludGVyIFRpZ2h0JyxcbiAgICAnSXJpc2ggR3JvdmVyJyxcbiAgICAnSXNsYW5kIE1vbWVudHMnLFxuICAgICdJc3RvayBXZWInLFxuICAgICdJdGFsaWFuYScsXG4gICAgJ0l0YWxpYW5ubycsXG4gICAgJ0l0aW0nLFxuICAgICdKYWNxdWVzIEZyYW5jb2lzJyxcbiAgICAnSmFjcXVlcyBGcmFuY29pcyBTaGFkb3cnLFxuICAgICdKYWxkaScsXG4gICAgJ0pldEJyYWlucyBNb25vJyxcbiAgICAnSmltIE5pZ2h0c2hhZGUnLFxuICAgICdKb2FuJyxcbiAgICAnSm9ja2V5IE9uZScsXG4gICAgJ0pvbGx5IExvZGdlcicsXG4gICAgJ0pvbWh1cmlhJyxcbiAgICAnSm9tb2xoYXJpJyxcbiAgICAnSm9zZWZpbiBTYW5zJyxcbiAgICAnSm9zZWZpbiBTbGFiJyxcbiAgICAnSm9zdCcsXG4gICAgJ0pvdGkgT25lJyxcbiAgICAnSnVhJyxcbiAgICAnSnVkc29uJyxcbiAgICAnSnVsZWUnLFxuICAgICdKdWxpdXMgU2FucyBPbmUnLFxuICAgICdKdW5nZScsXG4gICAgJ0p1cmEnLFxuICAgICdKdXN0IEFub3RoZXIgSGFuZCcsXG4gICAgJ0p1c3QgTWUgQWdhaW4gRG93biBIZXJlJyxcbiAgICAnSzJEJyxcbiAgICAnS2FibGFtbW8nLFxuICAgICdLYWR3YScsXG4gICAgJ0thaXNlaSBEZWNvbCcsXG4gICAgJ0thaXNlaSBIYXJ1bm9VbWknLFxuICAgICdLYWlzZWkgT3B0aScsXG4gICAgJ0thaXNlaSBUb2t1bWluJyxcbiAgICAnS2FsYW0nLFxuICAgICdLYW1lcm9uJyxcbiAgICAnS2FuaXQnLFxuICAgICdLYW50dW1ydXkgUHJvJyxcbiAgICAnS2FyYW50aW5hJyxcbiAgICAnS2FybGEnLFxuICAgICdLYXJtYScsXG4gICAgJ0thdGliZWgnLFxuICAgICdLYXVzaGFuIFNjcmlwdCcsXG4gICAgJ0thdml2YW5hcicsXG4gICAgJ0thdm9vbicsXG4gICAgJ0theSBQaG8gRHUnLFxuICAgICdLZGFtIFRobW9yIFBybycsXG4gICAgJ0tlYW5pYSBPbmUnLFxuICAgICdLZWxseSBTbGFiJyxcbiAgICAnS2VuaWEnLFxuICAgICdLaGFuZCcsXG4gICAgJ0tobWVyJyxcbiAgICAnS2h1bGEnLFxuICAgICdLaW5ncycsXG4gICAgJ0tpcmFuZyBIYWVyYW5nJyxcbiAgICAnS2l0ZSBPbmUnLFxuICAgICdLaXdpIE1hcnUnLFxuICAgICdLbGVlIE9uZScsXG4gICAgJ0tuZXdhdmUnLFxuICAgICdLb0hvJyxcbiAgICAnS29kY2hhc2FuJyxcbiAgICAnS29oIFNhbnRlcGhlYXAnLFxuICAgICdLb2xrZXIgQnJ1c2gnLFxuICAgICdLb25raG1lciBTbGVva2NoaGVyJyxcbiAgICAnS29zdWdpJyxcbiAgICAnS29zdWdpIE1hcnUnLFxuICAgICdLb3R0YSBPbmUnLFxuICAgICdLb3VsZW4nLFxuICAgICdLcmFua3knLFxuICAgICdLcmVvbicsXG4gICAgJ0tyaXN0aScsXG4gICAgJ0tyb25hIE9uZScsXG4gICAgJ0tydWInLFxuICAgICdLdWZhbScsXG4gICAgJ0t1bGltIFBhcmsnLFxuICAgICdLdW1hciBPbmUnLFxuICAgICdLdW1hciBPbmUgT3V0bGluZScsXG4gICAgJ0t1bWJoIFNhbnMnLFxuICAgICdLdXJhbGUnLFxuICAgICdMYSBCZWxsZSBBdXJvcmUnLFxuICAgICdMYWJyYWRhJyxcbiAgICAnTGFjcXVlcicsXG4gICAgJ0xhaWxhJyxcbiAgICAnTGFra2kgUmVkZHknLFxuICAgICdMYWxlemFyJyxcbiAgICAnTGFuY2Vsb3QnLFxuICAgICdMYW5nYXInLFxuICAgICdMYXRlZWYnLFxuICAgICdMYXRvJyxcbiAgICAnTGF2aXNobHkgWW91cnMnLFxuICAgICdMZWFndWUgR290aGljJyxcbiAgICAnTGVhZ3VlIFNjcmlwdCcsXG4gICAgJ0xlYWd1ZSBTcGFydGFuJyxcbiAgICAnTGVja2VybGkgT25lJyxcbiAgICAnTGVkZ2VyJyxcbiAgICAnTGVrdG9uJyxcbiAgICAnTGVtb24nLFxuICAgICdMZW1vbmFkYScsXG4gICAgJ0xleGVuZCcsXG4gICAgJ0xleGVuZCBEZWNhJyxcbiAgICAnTGV4ZW5kIEV4YScsXG4gICAgJ0xleGVuZCBHaWdhJyxcbiAgICAnTGV4ZW5kIE1lZ2EnLFxuICAgICdMZXhlbmQgUGV0YScsXG4gICAgJ0xleGVuZCBUZXJhJyxcbiAgICAnTGV4ZW5kIFpldHRhJyxcbiAgICAnTGlicmUgQmFyY29kZSAxMjgnLFxuICAgICdMaWJyZSBCYXJjb2RlIDEyOCBUZXh0JyxcbiAgICAnTGlicmUgQmFyY29kZSAzOScsXG4gICAgJ0xpYnJlIEJhcmNvZGUgMzkgRXh0ZW5kZWQnLFxuICAgICdMaWJyZSBCYXJjb2RlIDM5IEV4dGVuZGVkIFRleHQnLFxuICAgICdMaWJyZSBCYXJjb2RlIDM5IFRleHQnLFxuICAgICdMaWJyZSBCYXJjb2RlIEVBTjEzIFRleHQnLFxuICAgICdMaWJyZSBCYXNrZXJ2aWxsZScsXG4gICAgJ0xpYnJlIEJvZG9uaScsXG4gICAgJ0xpYnJlIENhc2xvbiBEaXNwbGF5JyxcbiAgICAnTGlicmUgQ2FzbG9uIFRleHQnLFxuICAgICdMaWJyZSBGcmFua2xpbicsXG4gICAgJ0xpY29yaWNlJyxcbiAgICAnTGlmZSBTYXZlcnMnLFxuICAgICdMaWxpdGEgT25lJyxcbiAgICAnTGlseSBTY3JpcHQgT25lJyxcbiAgICAnTGltZWxpZ2h0JyxcbiAgICAnTGluZGVuIEhpbGwnLFxuICAgICdMaW5lZm9udCcsXG4gICAgJ0xpc3UgQm9zYScsXG4gICAgJ0xpdGVyYXRhJyxcbiAgICAnTGl1IEppYW4gTWFvIENhbycsXG4gICAgJ0xpdnZpYycsXG4gICAgJ0xvYnN0ZXInLFxuICAgICdMb2JzdGVyIFR3bycsXG4gICAgJ0xvbmRyaW5hIE91dGxpbmUnLFxuICAgICdMb25kcmluYSBTaGFkb3cnLFxuICAgICdMb25kcmluYSBTa2V0Y2gnLFxuICAgICdMb25kcmluYSBTb2xpZCcsXG4gICAgJ0xvbmcgQ2FuZycsXG4gICAgJ0xvcmEnLFxuICAgICdMb3ZlIExpZ2h0JyxcbiAgICAnTG92ZSBZYSBMaWtlIEEgU2lzdGVyJyxcbiAgICAnTG92ZWQgYnkgdGhlIEtpbmcnLFxuICAgICdMb3ZlcnMgUXVhcnJlbCcsXG4gICAgJ0x1Y2tpZXN0IEd1eScsXG4gICAgJ0x1Z3Jhc2ltbycsXG4gICAgJ0x1bWFub3NpbW8nLFxuICAgICdMdW5hc2ltYScsXG4gICAgJ0x1c2l0YW5hJyxcbiAgICAnTHVzdHJpYScsXG4gICAgJ0x1eHVyaW91cyBSb21hbicsXG4gICAgJ0x1eHVyaW91cyBTY3JpcHQnLFxuICAgICdNIFBMVVMgMScsXG4gICAgJ00gUExVUyAxIENvZGUnLFxuICAgICdNIFBMVVMgMXAnLFxuICAgICdNIFBMVVMgMicsXG4gICAgJ00gUExVUyBDb2RlIExhdGluJyxcbiAgICAnTSBQTFVTIFJvdW5kZWQgMWMnLFxuICAgICdNYSBTaGFuIFpoZW5nJyxcbiAgICAnTWFjb25kbycsXG4gICAgJ01hY29uZG8gU3dhc2ggQ2FwcycsXG4gICAgJ01hZGEnLFxuICAgICdNYWdyYScsXG4gICAgJ01haWRlbiBPcmFuZ2UnLFxuICAgICdNYWl0cmVlJyxcbiAgICAnTWFqb3IgTW9ubyBEaXNwbGF5JyxcbiAgICAnTWFrbycsXG4gICAgJ01hbGknLFxuICAgICdNYWxsYW5uYScsXG4gICAgJ01hbmRhbGknLFxuICAgICdNYW5qYXJpJyxcbiAgICAnTWFucm9wZScsXG4gICAgJ01hbnNhbHZhJyxcbiAgICAnTWFudWFsZScsXG4gICAgJ01hcmNlbGx1cycsXG4gICAgJ01hcmNlbGx1cyBTQycsXG4gICAgJ01hcmNrIFNjcmlwdCcsXG4gICAgJ01hcmdhcmluZScsXG4gICAgJ01hcmhleScsXG4gICAgJ01hcmthemkgVGV4dCcsXG4gICAgJ01hcmtvIE9uZScsXG4gICAgJ01hcm1lbGFkJyxcbiAgICAnTWFydGVsJyxcbiAgICAnTWFydGVsIFNhbnMnLFxuICAgICdNYXJ0aWFuIE1vbm8nLFxuICAgICdNYXJ2ZWwnLFxuICAgICdNYXRlJyxcbiAgICAnTWF0ZSBTQycsXG4gICAgJ01hdmVuIFBybycsXG4gICAgJ01jTGFyZW4nLFxuICAgICdNZWEgQ3VscGEnLFxuICAgICdNZWRkb24nLFxuICAgICdNZWRpZXZhbFNoYXJwJyxcbiAgICAnTWVkdWxhIE9uZScsXG4gICAgJ01lZXJhIEluaW1haScsXG4gICAgJ01lZ3JpbScsXG4gICAgJ01laWUgU2NyaXB0JyxcbiAgICAnTWVvdyBTY3JpcHQnLFxuICAgICdNZXJpZW5kYScsXG4gICAgJ01lcnJpd2VhdGhlcicsXG4gICAgJ01lcnJpd2VhdGhlciBTYW5zJyxcbiAgICAnTWV0YWwnLFxuICAgICdNZXRhbCBNYW5pYScsXG4gICAgJ01ldGFtb3JwaG91cycsXG4gICAgJ01ldHJvcGhvYmljJyxcbiAgICAnTWljaHJvbWEnLFxuICAgICdNaWxvbmdhJyxcbiAgICAnTWlsdG9uaWFuJyxcbiAgICAnTWlsdG9uaWFuIFRhdHRvbycsXG4gICAgJ01pbmEnLFxuICAgICdNaW5nemF0JyxcbiAgICAnTWluaXZlcicsXG4gICAgJ01pcmlhbSBMaWJyZScsXG4gICAgJ01pcnphJyxcbiAgICAnTWlzcyBGYWphcmRvc2UnLFxuICAgICdNaXRyJyxcbiAgICAnTW9jaGl5IFBvcCBPbmUnLFxuICAgICdNb2NoaXkgUG9wIFAgT25lJyxcbiAgICAnTW9kYWsnLFxuICAgICdNb2Rlcm4gQW50aXF1YScsXG4gICAgJ01vZ3JhJyxcbiAgICAnTW9oYXZlJyxcbiAgICAnTW9pcmFpIE9uZScsXG4gICAgJ01vbGVuZ28nLFxuICAgICdNb2xsZScsXG4gICAgJ01vbmRhJyxcbiAgICAnTW9ub2ZldHQnLFxuICAgICdNb25vbWFuaWFjIE9uZScsXG4gICAgJ01vbm90b24nLFxuICAgICdNb25zaWV1ciBMYSBEb3VsYWlzZScsXG4gICAgJ01vbnRhZ2EnLFxuICAgICdNb250YWd1IFNsYWInLFxuICAgICdNb250ZUNhcmxvJyxcbiAgICAnTW9udGV6JyxcbiAgICAnTW9udHNlcnJhdCcsXG4gICAgJ01vbnRzZXJyYXQgQWx0ZXJuYXRlcycsXG4gICAgJ01vbnRzZXJyYXQgU3VicmF5YWRhJyxcbiAgICAnTW9vIExhaCBMYWgnLFxuICAgICdNb29saScsXG4gICAgJ01vb24gRGFuY2UnLFxuICAgICdNb3VsJyxcbiAgICAnTW91bHBhbGknLFxuICAgICdNb3VudGFpbnMgb2YgQ2hyaXN0bWFzJyxcbiAgICAnTW91c2UgTWVtb2lycycsXG4gICAgJ01yIEJlZGZvcnQnLFxuICAgICdNciBEYWZvZScsXG4gICAgJ01yIERlIEhhdmlsYW5kJyxcbiAgICAnTXJzIFNhaW50IERlbGFmaWVsZCcsXG4gICAgJ01ycyBTaGVwcGFyZHMnLFxuICAgICdNcyBNYWRpJyxcbiAgICAnTXVrdGEnLFxuICAgICdNdWt0YSBNYWhlZScsXG4gICAgJ011a3RhIE1hbGFyJyxcbiAgICAnTXVrdGEgVmFhbmknLFxuICAgICdNdWxpc2gnLFxuICAgICdNdXJlY2hvJyxcbiAgICAnTXVzZW9Nb2Rlcm5vJyxcbiAgICAnTXkgU291bCcsXG4gICAgJ015bmVydmUnLFxuICAgICdNeXN0ZXJ5IFF1ZXN0JyxcbiAgICAnTlRSJyxcbiAgICAnTmFibGEnLFxuICAgICdOYW51bSBCcnVzaCBTY3JpcHQnLFxuICAgICdOYW51bSBHb3RoaWMnLFxuICAgICdOYW51bSBHb3RoaWMgQ29kaW5nJyxcbiAgICAnTmFudW0gTXllb25nam8nLFxuICAgICdOYW51bSBQZW4gU2NyaXB0JyxcbiAgICAnTmFybm9vcicsXG4gICAgJ05lb25kZXJ0aGF3JyxcbiAgICAnTmVya28gT25lJyxcbiAgICAnTmV1Y2hhJyxcbiAgICAnTmV1dG9uJyxcbiAgICAnTmV3IFJvY2tlcicsXG4gICAgJ05ldyBUZWdvbWluJyxcbiAgICAnTmV3cyBDeWNsZScsXG4gICAgJ05ld3NyZWFkZXInLFxuICAgICdOaWNvbm5lJyxcbiAgICAnTmlyYW1pdCcsXG4gICAgJ05peGllIE9uZScsXG4gICAgJ05vYmlsZScsXG4gICAgJ05va29yYScsXG4gICAgJ05vcmljYW4nLFxuICAgICdOb3NpZmVyJyxcbiAgICAnTm90YWJsZScsXG4gICAgJ05vdGhpbmcgWW91IENvdWxkIERvJyxcbiAgICAnTm90aWNpYSBUZXh0JyxcbiAgICAnTm90byBDb2xvciBFbW9qaScsXG4gICAgJ05vdG8gRW1vamknLFxuICAgICdOb3RvIEt1ZmkgQXJhYmljJyxcbiAgICAnTm90byBNdXNpYycsXG4gICAgJ05vdG8gTmFza2ggQXJhYmljJyxcbiAgICAnTm90byBOYXN0YWxpcSBVcmR1JyxcbiAgICAnTm90byBSYXNoaSBIZWJyZXcnLFxuICAgICdOb3RvIFNhbnMnLFxuICAgICdOb3RvIFNhbnMgQWRsYW0nLFxuICAgICdOb3RvIFNhbnMgQWRsYW0gVW5qb2luZWQnLFxuICAgICdOb3RvIFNhbnMgQW5hdG9saWFuIEhpZXJvZ2x5cGhzJyxcbiAgICAnTm90byBTYW5zIEFyYWJpYycsXG4gICAgJ05vdG8gU2FucyBBcm1lbmlhbicsXG4gICAgJ05vdG8gU2FucyBBdmVzdGFuJyxcbiAgICAnTm90byBTYW5zIEJhbGluZXNlJyxcbiAgICAnTm90byBTYW5zIEJhbXVtJyxcbiAgICAnTm90byBTYW5zIEJhc3NhIFZhaCcsXG4gICAgJ05vdG8gU2FucyBCYXRhaycsXG4gICAgJ05vdG8gU2FucyBCZW5nYWxpJyxcbiAgICAnTm90byBTYW5zIEJoYWlrc3VraScsXG4gICAgJ05vdG8gU2FucyBCcmFobWknLFxuICAgICdOb3RvIFNhbnMgQnVnaW5lc2UnLFxuICAgICdOb3RvIFNhbnMgQnVoaWQnLFxuICAgICdOb3RvIFNhbnMgQ2FuYWRpYW4gQWJvcmlnaW5hbCcsXG4gICAgJ05vdG8gU2FucyBDYXJpYW4nLFxuICAgICdOb3RvIFNhbnMgQ2F1Y2FzaWFuIEFsYmFuaWFuJyxcbiAgICAnTm90byBTYW5zIENoYWttYScsXG4gICAgJ05vdG8gU2FucyBDaGFtJyxcbiAgICAnTm90byBTYW5zIENoZXJva2VlJyxcbiAgICAnTm90byBTYW5zIENob3Jhc21pYW4nLFxuICAgICdOb3RvIFNhbnMgQ29wdGljJyxcbiAgICAnTm90byBTYW5zIEN1bmVpZm9ybScsXG4gICAgJ05vdG8gU2FucyBDeXByaW90JyxcbiAgICAnTm90byBTYW5zIEN5cHJvIE1pbm9hbicsXG4gICAgJ05vdG8gU2FucyBEZXNlcmV0JyxcbiAgICAnTm90byBTYW5zIERldmFuYWdhcmknLFxuICAgICdOb3RvIFNhbnMgRGlzcGxheScsXG4gICAgJ05vdG8gU2FucyBEdXBsb3lhbicsXG4gICAgJ05vdG8gU2FucyBFZ3lwdGlhbiBIaWVyb2dseXBocycsXG4gICAgJ05vdG8gU2FucyBFbGJhc2FuJyxcbiAgICAnTm90byBTYW5zIEVseW1haWMnLFxuICAgICdOb3RvIFNhbnMgRXRoaW9waWMnLFxuICAgICdOb3RvIFNhbnMgR2VvcmdpYW4nLFxuICAgICdOb3RvIFNhbnMgR2xhZ29saXRpYycsXG4gICAgJ05vdG8gU2FucyBHb3RoaWMnLFxuICAgICdOb3RvIFNhbnMgR3JhbnRoYScsXG4gICAgJ05vdG8gU2FucyBHdWphcmF0aScsXG4gICAgJ05vdG8gU2FucyBHdW5qYWxhIEdvbmRpJyxcbiAgICAnTm90byBTYW5zIEd1cm11a2hpJyxcbiAgICAnTm90byBTYW5zIEhLJyxcbiAgICAnTm90byBTYW5zIEhhbmlmaSBSb2hpbmd5YScsXG4gICAgJ05vdG8gU2FucyBIYW51bm9vJyxcbiAgICAnTm90byBTYW5zIEhhdHJhbicsXG4gICAgJ05vdG8gU2FucyBIZWJyZXcnLFxuICAgICdOb3RvIFNhbnMgSW1wZXJpYWwgQXJhbWFpYycsXG4gICAgJ05vdG8gU2FucyBJbmRpYyBTaXlhcSBOdW1iZXJzJyxcbiAgICAnTm90byBTYW5zIEluc2NyaXB0aW9uYWwgUGFobGF2aScsXG4gICAgJ05vdG8gU2FucyBJbnNjcmlwdGlvbmFsIFBhcnRoaWFuJyxcbiAgICAnTm90byBTYW5zIEpQJyxcbiAgICAnTm90byBTYW5zIEphdmFuZXNlJyxcbiAgICAnTm90byBTYW5zIEtSJyxcbiAgICAnTm90byBTYW5zIEthaXRoaScsXG4gICAgJ05vdG8gU2FucyBLYW5uYWRhJyxcbiAgICAnTm90byBTYW5zIEthd2knLFxuICAgICdOb3RvIFNhbnMgS2F5YWggTGknLFxuICAgICdOb3RvIFNhbnMgS2hhcm9zaHRoaScsXG4gICAgJ05vdG8gU2FucyBLaG1lcicsXG4gICAgJ05vdG8gU2FucyBLaG9qa2knLFxuICAgICdOb3RvIFNhbnMgS2h1ZGF3YWRpJyxcbiAgICAnTm90byBTYW5zIExhbycsXG4gICAgJ05vdG8gU2FucyBMYW8gTG9vcGVkJyxcbiAgICAnTm90byBTYW5zIExlcGNoYScsXG4gICAgJ05vdG8gU2FucyBMaW1idScsXG4gICAgJ05vdG8gU2FucyBMaW5lYXIgQScsXG4gICAgJ05vdG8gU2FucyBMaW5lYXIgQicsXG4gICAgJ05vdG8gU2FucyBMaXN1JyxcbiAgICAnTm90byBTYW5zIEx5Y2lhbicsXG4gICAgJ05vdG8gU2FucyBMeWRpYW4nLFxuICAgICdOb3RvIFNhbnMgTWFoYWphbmknLFxuICAgICdOb3RvIFNhbnMgTWFsYXlhbGFtJyxcbiAgICAnTm90byBTYW5zIE1hbmRhaWMnLFxuICAgICdOb3RvIFNhbnMgTWFuaWNoYWVhbicsXG4gICAgJ05vdG8gU2FucyBNYXJjaGVuJyxcbiAgICAnTm90byBTYW5zIE1hc2FyYW0gR29uZGknLFxuICAgICdOb3RvIFNhbnMgTWF0aCcsXG4gICAgJ05vdG8gU2FucyBNYXlhbiBOdW1lcmFscycsXG4gICAgJ05vdG8gU2FucyBNZWRlZmFpZHJpbicsXG4gICAgJ05vdG8gU2FucyBNZWV0ZWkgTWF5ZWsnLFxuICAgICdOb3RvIFNhbnMgTWVuZGUgS2lrYWt1aScsXG4gICAgJ05vdG8gU2FucyBNZXJvaXRpYycsXG4gICAgJ05vdG8gU2FucyBNaWFvJyxcbiAgICAnTm90byBTYW5zIE1vZGknLFxuICAgICdOb3RvIFNhbnMgTW9uZ29saWFuJyxcbiAgICAnTm90byBTYW5zIE1vbm8nLFxuICAgICdOb3RvIFNhbnMgTXJvJyxcbiAgICAnTm90byBTYW5zIE11bHRhbmknLFxuICAgICdOb3RvIFNhbnMgTXlhbm1hcicsXG4gICAgJ05vdG8gU2FucyBOS28nLFxuICAgICdOb3RvIFNhbnMgTktvIFVuam9pbmVkJyxcbiAgICAnTm90byBTYW5zIE5hYmF0YWVhbicsXG4gICAgJ05vdG8gU2FucyBOYWcgTXVuZGFyaScsXG4gICAgJ05vdG8gU2FucyBOYW5kaW5hZ2FyaScsXG4gICAgJ05vdG8gU2FucyBOZXcgVGFpIEx1ZScsXG4gICAgJ05vdG8gU2FucyBOZXdhJyxcbiAgICAnTm90byBTYW5zIE51c2h1JyxcbiAgICAnTm90byBTYW5zIE9naGFtJyxcbiAgICAnTm90byBTYW5zIE9sIENoaWtpJyxcbiAgICAnTm90byBTYW5zIE9sZCBIdW5nYXJpYW4nLFxuICAgICdOb3RvIFNhbnMgT2xkIEl0YWxpYycsXG4gICAgJ05vdG8gU2FucyBPbGQgTm9ydGggQXJhYmlhbicsXG4gICAgJ05vdG8gU2FucyBPbGQgUGVybWljJyxcbiAgICAnTm90byBTYW5zIE9sZCBQZXJzaWFuJyxcbiAgICAnTm90byBTYW5zIE9sZCBTb2dkaWFuJyxcbiAgICAnTm90byBTYW5zIE9sZCBTb3V0aCBBcmFiaWFuJyxcbiAgICAnTm90byBTYW5zIE9sZCBUdXJraWMnLFxuICAgICdOb3RvIFNhbnMgT3JpeWEnLFxuICAgICdOb3RvIFNhbnMgT3NhZ2UnLFxuICAgICdOb3RvIFNhbnMgT3NtYW55YScsXG4gICAgJ05vdG8gU2FucyBQYWhhd2ggSG1vbmcnLFxuICAgICdOb3RvIFNhbnMgUGFsbXlyZW5lJyxcbiAgICAnTm90byBTYW5zIFBhdSBDaW4gSGF1JyxcbiAgICAnTm90byBTYW5zIFBoYWdzIFBhJyxcbiAgICAnTm90byBTYW5zIFBob2VuaWNpYW4nLFxuICAgICdOb3RvIFNhbnMgUHNhbHRlciBQYWhsYXZpJyxcbiAgICAnTm90byBTYW5zIFJlamFuZycsXG4gICAgJ05vdG8gU2FucyBSdW5pYycsXG4gICAgJ05vdG8gU2FucyBTQycsXG4gICAgJ05vdG8gU2FucyBTYW1hcml0YW4nLFxuICAgICdOb3RvIFNhbnMgU2F1cmFzaHRyYScsXG4gICAgJ05vdG8gU2FucyBTaGFyYWRhJyxcbiAgICAnTm90byBTYW5zIFNoYXZpYW4nLFxuICAgICdOb3RvIFNhbnMgU2lkZGhhbScsXG4gICAgJ05vdG8gU2FucyBTaWduV3JpdGluZycsXG4gICAgJ05vdG8gU2FucyBTaW5oYWxhJyxcbiAgICAnTm90byBTYW5zIFNvZ2RpYW4nLFxuICAgICdOb3RvIFNhbnMgU29yYSBTb21wZW5nJyxcbiAgICAnTm90byBTYW5zIFNveW9tYm8nLFxuICAgICdOb3RvIFNhbnMgU3VuZGFuZXNlJyxcbiAgICAnTm90byBTYW5zIFN5bG90aSBOYWdyaScsXG4gICAgJ05vdG8gU2FucyBTeW1ib2xzJyxcbiAgICAnTm90byBTYW5zIFN5bWJvbHMgMicsXG4gICAgJ05vdG8gU2FucyBTeXJpYWMnLFxuICAgICdOb3RvIFNhbnMgU3lyaWFjIEVhc3Rlcm4nLFxuICAgICdOb3RvIFNhbnMgVEMnLFxuICAgICdOb3RvIFNhbnMgVGFnYWxvZycsXG4gICAgJ05vdG8gU2FucyBUYWdiYW53YScsXG4gICAgJ05vdG8gU2FucyBUYWkgTGUnLFxuICAgICdOb3RvIFNhbnMgVGFpIFRoYW0nLFxuICAgICdOb3RvIFNhbnMgVGFpIFZpZXQnLFxuICAgICdOb3RvIFNhbnMgVGFrcmknLFxuICAgICdOb3RvIFNhbnMgVGFtaWwnLFxuICAgICdOb3RvIFNhbnMgVGFtaWwgU3VwcGxlbWVudCcsXG4gICAgJ05vdG8gU2FucyBUYW5nc2EnLFxuICAgICdOb3RvIFNhbnMgVGVsdWd1JyxcbiAgICAnTm90byBTYW5zIFRoYWFuYScsXG4gICAgJ05vdG8gU2FucyBUaGFpJyxcbiAgICAnTm90byBTYW5zIFRoYWkgTG9vcGVkJyxcbiAgICAnTm90byBTYW5zIFRpZmluYWdoJyxcbiAgICAnTm90byBTYW5zIFRpcmh1dGEnLFxuICAgICdOb3RvIFNhbnMgVWdhcml0aWMnLFxuICAgICdOb3RvIFNhbnMgVmFpJyxcbiAgICAnTm90byBTYW5zIFZpdGhrdXFpJyxcbiAgICAnTm90byBTYW5zIFdhbmNobycsXG4gICAgJ05vdG8gU2FucyBXYXJhbmcgQ2l0aScsXG4gICAgJ05vdG8gU2FucyBZaScsXG4gICAgJ05vdG8gU2FucyBaYW5hYmF6YXIgU3F1YXJlJyxcbiAgICAnTm90byBTZXJpZicsXG4gICAgJ05vdG8gU2VyaWYgQWhvbScsXG4gICAgJ05vdG8gU2VyaWYgQXJtZW5pYW4nLFxuICAgICdOb3RvIFNlcmlmIEJhbGluZXNlJyxcbiAgICAnTm90byBTZXJpZiBCZW5nYWxpJyxcbiAgICAnTm90byBTZXJpZiBEZXZhbmFnYXJpJyxcbiAgICAnTm90byBTZXJpZiBEaXNwbGF5JyxcbiAgICAnTm90byBTZXJpZiBEb2dyYScsXG4gICAgJ05vdG8gU2VyaWYgRXRoaW9waWMnLFxuICAgICdOb3RvIFNlcmlmIEdlb3JnaWFuJyxcbiAgICAnTm90byBTZXJpZiBHcmFudGhhJyxcbiAgICAnTm90byBTZXJpZiBHdWphcmF0aScsXG4gICAgJ05vdG8gU2VyaWYgR3VybXVraGknLFxuICAgICdOb3RvIFNlcmlmIEhLJyxcbiAgICAnTm90byBTZXJpZiBIZWJyZXcnLFxuICAgICdOb3RvIFNlcmlmIEpQJyxcbiAgICAnTm90byBTZXJpZiBLUicsXG4gICAgJ05vdG8gU2VyaWYgS2FubmFkYScsXG4gICAgJ05vdG8gU2VyaWYgS2hpdGFuIFNtYWxsIFNjcmlwdCcsXG4gICAgJ05vdG8gU2VyaWYgS2htZXInLFxuICAgICdOb3RvIFNlcmlmIEtob2praScsXG4gICAgJ05vdG8gU2VyaWYgTGFvJyxcbiAgICAnTm90byBTZXJpZiBNYWthc2FyJyxcbiAgICAnTm90byBTZXJpZiBNYWxheWFsYW0nLFxuICAgICdOb3RvIFNlcmlmIE15YW5tYXInLFxuICAgICdOb3RvIFNlcmlmIE5QIEhtb25nJyxcbiAgICAnTm90byBTZXJpZiBPbGQgVXlnaHVyJyxcbiAgICAnTm90byBTZXJpZiBPcml5YScsXG4gICAgJ05vdG8gU2VyaWYgT3R0b21hbiBTaXlhcScsXG4gICAgJ05vdG8gU2VyaWYgU0MnLFxuICAgICdOb3RvIFNlcmlmIFNpbmhhbGEnLFxuICAgICdOb3RvIFNlcmlmIFRDJyxcbiAgICAnTm90byBTZXJpZiBUYW1pbCcsXG4gICAgJ05vdG8gU2VyaWYgVGFuZ3V0JyxcbiAgICAnTm90byBTZXJpZiBUZWx1Z3UnLFxuICAgICdOb3RvIFNlcmlmIFRoYWknLFxuICAgICdOb3RvIFNlcmlmIFRpYmV0YW4nLFxuICAgICdOb3RvIFNlcmlmIFRvdG8nLFxuICAgICdOb3RvIFNlcmlmIFZpdGhrdXFpJyxcbiAgICAnTm90byBTZXJpZiBZZXppZGknLFxuICAgICdOb3RvIFRyYWRpdGlvbmFsIE51c2h1JyxcbiAgICAnTm92YSBDdXQnLFxuICAgICdOb3ZhIEZsYXQnLFxuICAgICdOb3ZhIE1vbm8nLFxuICAgICdOb3ZhIE92YWwnLFxuICAgICdOb3ZhIFJvdW5kJyxcbiAgICAnTm92YSBTY3JpcHQnLFxuICAgICdOb3ZhIFNsaW0nLFxuICAgICdOb3ZhIFNxdWFyZScsXG4gICAgJ051bWFucycsXG4gICAgJ051bml0bycsXG4gICAgJ051bml0byBTYW5zJyxcbiAgICAnTnVvc3UgU0lMJyxcbiAgICAnT2RpYmVlIFNhbnMnLFxuICAgICdPZG9yIE1lYW4gQ2hleScsXG4gICAgJ09mZnNpZGUnLFxuICAgICdPaScsXG4gICAgJ09sZCBTdGFuZGFyZCBUVCcsXG4gICAgJ09sZGVuYnVyZycsXG4gICAgJ09sZScsXG4gICAgJ09sZW8gU2NyaXB0JyxcbiAgICAnT2xlbyBTY3JpcHQgU3dhc2ggQ2FwcycsXG4gICAgJ09uZXN0JyxcbiAgICAnT29vaCBCYWJ5JyxcbiAgICAnT3BlbiBTYW5zJyxcbiAgICAnT3JhbmllbmJhdW0nLFxuICAgICdPcmJpdCcsXG4gICAgJ09yYml0cm9uJyxcbiAgICAnT3JlZ2FubycsXG4gICAgJ09yZWxlZ2EgT25lJyxcbiAgICAnT3JpZW50YScsXG4gICAgJ09yaWdpbmFsIFN1cmZlcicsXG4gICAgJ09zd2FsZCcsXG4gICAgJ091dGZpdCcsXG4gICAgJ092ZXIgdGhlIFJhaW5ib3cnLFxuICAgICdPdmVybG9jaycsXG4gICAgJ092ZXJsb2NrIFNDJyxcbiAgICAnT3ZlcnBhc3MnLFxuICAgICdPdmVycGFzcyBNb25vJyxcbiAgICAnT3ZvJyxcbiAgICAnT3hhbml1bScsXG4gICAgJ094eWdlbicsXG4gICAgJ094eWdlbiBNb25vJyxcbiAgICAnUFQgTW9ubycsXG4gICAgJ1BUIFNhbnMnLFxuICAgICdQVCBTYW5zIENhcHRpb24nLFxuICAgICdQVCBTYW5zIE5hcnJvdycsXG4gICAgJ1BUIFNlcmlmJyxcbiAgICAnUFQgU2VyaWYgQ2FwdGlvbicsXG4gICAgJ1BhY2lmaWNvJyxcbiAgICAnUGFkYXVrJyxcbiAgICAnUGFkeWFra2UgRXhwYW5kZWQgT25lJyxcbiAgICAnUGFsYW5xdWluJyxcbiAgICAnUGFsYW5xdWluIERhcmsnLFxuICAgICdQYWxldHRlIE1vc2FpYycsXG4gICAgJ1BhbmdvbGluJyxcbiAgICAnUGFwcmlrYScsXG4gICAgJ1BhcmlzaWVubmUnLFxuICAgICdQYXNzZXJvIE9uZScsXG4gICAgJ1Bhc3Npb24gT25lJyxcbiAgICAnUGFzc2lvbnMgQ29uZmxpY3QnLFxuICAgICdQYXRod2F5IEV4dHJlbWUnLFxuICAgICdQYXRod2F5IEdvdGhpYyBPbmUnLFxuICAgICdQYXRyaWNrIEhhbmQnLFxuICAgICdQYXRyaWNrIEhhbmQgU0MnLFxuICAgICdQYXR0YXlhJyxcbiAgICAnUGF0dWEgT25lJyxcbiAgICAnUGF2YW5hbScsXG4gICAgJ1BheXRvbmUgT25lJyxcbiAgICAnUGVkZGFuYScsXG4gICAgJ1BlcmFsdGEnLFxuICAgICdQZXJtYW5lbnQgTWFya2VyJyxcbiAgICAnUGV0ZW1vc3MnLFxuICAgICdQZXRpdCBGb3JtYWwgU2NyaXB0JyxcbiAgICAnUGV0cm9uYScsXG4gICAgJ1BoaWxvc29waGVyJyxcbiAgICAnUGh1ZHUnLFxuICAgICdQaWF6em9sbGEnLFxuICAgICdQaWVkcmEnLFxuICAgICdQaW55b24gU2NyaXB0JyxcbiAgICAnUGlyYXRhIE9uZScsXG4gICAgJ1BpeGVsaWZ5IFNhbnMnLFxuICAgICdQbGFzdGVyJyxcbiAgICAnUGxheScsXG4gICAgJ1BsYXliYWxsJyxcbiAgICAnUGxheWZhaXInLFxuICAgICdQbGF5ZmFpciBEaXNwbGF5JyxcbiAgICAnUGxheWZhaXIgRGlzcGxheSBTQycsXG4gICAgJ1BsYXlwZW4gU2FucycsXG4gICAgJ1BsdXMgSmFrYXJ0YSBTYW5zJyxcbiAgICAnUG9ka292YScsXG4gICAgJ1BvaXJldCBPbmUnLFxuICAgICdQb2xsZXIgT25lJyxcbiAgICAnUG9sdGF3c2tpIE5vd3knLFxuICAgICdQb2x5JyxcbiAgICAnUG9tcGllcmUnLFxuICAgICdQb250YW5vIFNhbnMnLFxuICAgICdQb29yIFN0b3J5JyxcbiAgICAnUG9wcGlucycsXG4gICAgJ1BvcnQgTGxpZ2F0IFNhbnMnLFxuICAgICdQb3J0IExsaWdhdCBTbGFiJyxcbiAgICAnUG90dGEgT25lJyxcbiAgICAnUHJhZ2F0aSBOYXJyb3cnLFxuICAgICdQcmFpc2UnLFxuICAgICdQcmF0YScsXG4gICAgJ1ByZWFodmloZWFyJyxcbiAgICAnUHJlc3MgU3RhcnQgMlAnLFxuICAgICdQcmlkaScsXG4gICAgJ1ByaW5jZXNzIFNvZmlhJyxcbiAgICAnUHJvY2lvbm8nLFxuICAgICdQcm9tcHQnLFxuICAgICdQcm9zdG8gT25lJyxcbiAgICAnUHJvemEgTGlicmUnLFxuICAgICdQdWJsaWMgU2FucycsXG4gICAgJ1B1cHBpZXMgUGxheScsXG4gICAgJ1B1cml0YW4nLFxuICAgICdQdXJwbGUgUHVyc2UnLFxuICAgICdRYWhpcmknLFxuICAgICdRdWFuZG8nLFxuICAgICdRdWFudGljbycsXG4gICAgJ1F1YXR0cm9jZW50bycsXG4gICAgJ1F1YXR0cm9jZW50byBTYW5zJyxcbiAgICAnUXVlc3RyaWFsJyxcbiAgICAnUXVpY2tzYW5kJyxcbiAgICAnUXVpbnRlc3NlbnRpYWwnLFxuICAgICdRd2lnbGV5JyxcbiAgICAnUXdpdGNoZXIgR3J5cGVuJyxcbiAgICAnUkVNJyxcbiAgICAnUmFjaW5nIFNhbnMgT25lJyxcbiAgICAnUmFkaW8gQ2FuYWRhJyxcbiAgICAnUmFkbGV5JyxcbiAgICAnUmFqZGhhbmknLFxuICAgICdSYWtrYXMnLFxuICAgICdSYWxld2F5JyxcbiAgICAnUmFsZXdheSBEb3RzJyxcbiAgICAnUmFtYWJoYWRyYScsXG4gICAgJ1JhbWFyYWphJyxcbiAgICAnUmFtYmxhJyxcbiAgICAnUmFtbWV0dG8gT25lJyxcbiAgICAnUmFtcGFydCBPbmUnLFxuICAgICdSYW5jaGVycycsXG4gICAgJ1JhbmNobycsXG4gICAgJ1JhbmdhJyxcbiAgICAnUmFzYScsXG4gICAgJ1JhdGlvbmFsZScsXG4gICAgJ1JhdmkgUHJha2FzaCcsXG4gICAgJ1JlYWRleCBQcm8nLFxuICAgICdSZWN1cnNpdmUnLFxuICAgICdSZWQgSGF0IERpc3BsYXknLFxuICAgICdSZWQgSGF0IE1vbm8nLFxuICAgICdSZWQgSGF0IFRleHQnLFxuICAgICdSZWQgUm9zZScsXG4gICAgJ1JlZGFjdGVkJyxcbiAgICAnUmVkYWN0ZWQgU2NyaXB0JyxcbiAgICAnUmVkcmVzc2VkJyxcbiAgICAnUmVlbSBLdWZpJyxcbiAgICAnUmVlbSBLdWZpIEZ1bicsXG4gICAgJ1JlZW0gS3VmaSBJbmsnLFxuICAgICdSZWVuaWUgQmVhbmllJyxcbiAgICAnUmVnZ2FlIE9uZScsXG4gICAgJ1JldmFsaWEnLFxuICAgICdSaG9kaXVtIExpYnJlJyxcbiAgICAnUmliZXllJyxcbiAgICAnUmliZXllIE1hcnJvdycsXG4gICAgJ1JpZ2h0ZW91cycsXG4gICAgJ1Jpc3F1ZScsXG4gICAgJ1JvYWQgUmFnZScsXG4gICAgJ1JvYm90bycsXG4gICAgJ1JvYm90byBDb25kZW5zZWQnLFxuICAgICdSb2JvdG8gRmxleCcsXG4gICAgJ1JvYm90byBNb25vJyxcbiAgICAnUm9ib3RvIFNlcmlmJyxcbiAgICAnUm9ib3RvIFNsYWInLFxuICAgICdSb2NoZXN0ZXInLFxuICAgICdSb2NrIDNEJyxcbiAgICAnUm9jayBTYWx0JyxcbiAgICAnUm9ja25Sb2xsIE9uZScsXG4gICAgJ1Jva2tpdHQnLFxuICAgICdSb21hbmVzY28nLFxuICAgICdSb3BhIFNhbnMnLFxuICAgICdSb3NhcmlvJyxcbiAgICAnUm9zYXJpdm8nLFxuICAgICdSb3VnZSBTY3JpcHQnLFxuICAgICdSb3dkaWVzJyxcbiAgICAnUm96aGEgT25lJyxcbiAgICAnUnViaWsnLFxuICAgICdSdWJpayA4MHMgRmFkZScsXG4gICAgJ1J1YmlrIEJlYXN0bHknLFxuICAgICdSdWJpayBCdWJibGVzJyxcbiAgICAnUnViaWsgQnVybmVkJyxcbiAgICAnUnViaWsgRGlydCcsXG4gICAgJ1J1YmlrIERpc3RyZXNzZWQnLFxuICAgICdSdWJpayBHZW1zdG9uZXMnLFxuICAgICdSdWJpayBHbGl0Y2gnLFxuICAgICdSdWJpayBJc28nLFxuICAgICdSdWJpayBNYXJrZXIgSGF0Y2gnLFxuICAgICdSdWJpayBNYXplJyxcbiAgICAnUnViaWsgTWljcm9iZScsXG4gICAgJ1J1YmlrIE1vbm8gT25lJyxcbiAgICAnUnViaWsgTW9vbnJvY2tzJyxcbiAgICAnUnViaWsgUGl4ZWxzJyxcbiAgICAnUnViaWsgUHVkZGxlcycsXG4gICAgJ1J1YmlrIFNwcmF5IFBhaW50JyxcbiAgICAnUnViaWsgU3Rvcm0nLFxuICAgICdSdWJpayBWaW55bCcsXG4gICAgJ1J1YmlrIFdldCBQYWludCcsXG4gICAgJ1J1ZGEnLFxuICAgICdSdWZpbmEnLFxuICAgICdSdWdlIEJvb2dpZScsXG4gICAgJ1J1bHVrbycsXG4gICAgJ1J1bSBSYWlzaW4nLFxuICAgICdSdXNsYW4gRGlzcGxheScsXG4gICAgJ1J1c3NvIE9uZScsXG4gICAgJ1J1dGhpZScsXG4gICAgJ1J1d3VkdScsXG4gICAgJ1J5ZScsXG4gICAgJ1NUSVggVHdvIFRleHQnLFxuICAgICdTYWNyYW1lbnRvJyxcbiAgICAnU2FoaXR5YScsXG4gICAgJ1NhaWwnLFxuICAgICdTYWlyYScsXG4gICAgJ1NhaXJhIENvbmRlbnNlZCcsXG4gICAgJ1NhaXJhIEV4dHJhIENvbmRlbnNlZCcsXG4gICAgJ1NhaXJhIFNlbWkgQ29uZGVuc2VkJyxcbiAgICAnU2FpcmEgU3RlbmNpbCBPbmUnLFxuICAgICdTYWxzYScsXG4gICAgJ1NhbmNoZXonLFxuICAgICdTYW5jcmVlaycsXG4gICAgJ1NhbnNpdGEnLFxuICAgICdTYW5zaXRhIFN3YXNoZWQnLFxuICAgICdTYXJhYnVuJyxcbiAgICAnU2FyYWxhJyxcbiAgICAnU2FyaW5hJyxcbiAgICAnU2FycGFuY2gnLFxuICAgICdTYXNzeSBGcmFzcycsXG4gICAgJ1NhdGlzZnknLFxuICAgICdTYXdhcmFiaSBHb3RoaWMnLFxuICAgICdTYXdhcmFiaSBNaW5jaG8nLFxuICAgICdTY2FkYScsXG4gICAgJ1NjaGVoZXJhemFkZSBOZXcnLFxuICAgICdTY2hpYnN0ZWQgR3JvdGVzaycsXG4gICAgJ1NjaG9vbGJlbGwnLFxuICAgICdTY29wZSBPbmUnLFxuICAgICdTZWF3ZWVkIFNjcmlwdCcsXG4gICAgJ1NlY3VsYXIgT25lJyxcbiAgICAnU2VkZ3dpY2sgQXZlJyxcbiAgICAnU2VkZ3dpY2sgQXZlIERpc3BsYXknLFxuICAgICdTZW4nLFxuICAgICdTZW5kIEZsb3dlcnMnLFxuICAgICdTZXZpbGxhbmEnLFxuICAgICdTZXltb3VyIE9uZScsXG4gICAgJ1NoYWRvd3MgSW50byBMaWdodCcsXG4gICAgJ1NoYWRvd3MgSW50byBMaWdodCBUd28nLFxuICAgICdTaGFsaW1hcicsXG4gICAgJ1NoYW50ZWxsIFNhbnMnLFxuICAgICdTaGFudGknLFxuICAgICdTaGFyZScsXG4gICAgJ1NoYXJlIFRlY2gnLFxuICAgICdTaGFyZSBUZWNoIE1vbm8nLFxuICAgICdTaGlwcG9yaSBBbnRpcXVlJyxcbiAgICAnU2hpcHBvcmkgQW50aXF1ZSBCMScsXG4gICAgJ1NoaXBwb3JpIE1pbmNobycsXG4gICAgJ1NoaXBwb3JpIE1pbmNobyBCMScsXG4gICAgJ1NoaXp1cnUnLFxuICAgICdTaG9qdW1hcnUnLFxuICAgICdTaG9ydCBTdGFjaycsXG4gICAgJ1NocmlraGFuZCcsXG4gICAgJ1NpZW1yZWFwJyxcbiAgICAnU2lnbWFyJyxcbiAgICAnU2lnbWFyIE9uZScsXG4gICAgJ1NpZ25pa2EnLFxuICAgICdTaWduaWthIE5lZ2F0aXZlJyxcbiAgICAnU2lsa3NjcmVlbicsXG4gICAgJ1NpbW9uZXR0YScsXG4gICAgJ1NpbmdsZSBEYXknLFxuICAgICdTaW50b255JyxcbiAgICAnU2lyaW4gU3RlbmNpbCcsXG4gICAgJ1NpeCBDYXBzJyxcbiAgICAnU2tyYW5qaScsXG4gICAgJ1NsYWJvIDEzcHgnLFxuICAgICdTbGFibyAyN3B4JyxcbiAgICAnU2xhY2tleScsXG4gICAgJ1NsYWNrc2lkZSBPbmUnLFxuICAgICdTbW9rdW0nLFxuICAgICdTbW9vY2gnLFxuICAgICdTbW9vY2ggU2FucycsXG4gICAgJ1NteXRoZScsXG4gICAgJ1NuaWdsZXQnLFxuICAgICdTbmlwcGV0JyxcbiAgICAnU25vd2J1cnN0IE9uZScsXG4gICAgJ1NvZmFkaSBPbmUnLFxuICAgICdTb2ZpYScsXG4gICAgJ1NvZmlhIFNhbnMnLFxuICAgICdTb2ZpYSBTYW5zIENvbmRlbnNlZCcsXG4gICAgJ1NvZmlhIFNhbnMgRXh0cmEgQ29uZGVuc2VkJyxcbiAgICAnU29maWEgU2FucyBTZW1pIENvbmRlbnNlZCcsXG4gICAgJ1NvbGl0cmVvJyxcbiAgICAnU29sd2F5JyxcbiAgICAnU29tZXR5cGUgTW9ubycsXG4gICAgJ1NvbmcgTXl1bmcnLFxuICAgICdTb25vJyxcbiAgICAnU29uc2llIE9uZScsXG4gICAgJ1NvcmEnLFxuICAgICdTb3J0cyBNaWxsIEdvdWR5JyxcbiAgICAnU291cmNlIENvZGUgUHJvJyxcbiAgICAnU291cmNlIFNhbnMgMycsXG4gICAgJ1NvdXJjZSBTZXJpZiA0JyxcbiAgICAnU3BhY2UgR3JvdGVzaycsXG4gICAgJ1NwYWNlIE1vbm8nLFxuICAgICdTcGVjaWFsIEVsaXRlJyxcbiAgICAnU3BlY3RyYWwnLFxuICAgICdTcGVjdHJhbCBTQycsXG4gICAgJ1NwaWN5IFJpY2UnLFxuICAgICdTcGlubmFrZXInLFxuICAgICdTcGlyYXgnLFxuICAgICdTcGxhc2gnLFxuICAgICdTcGxpbmUgU2FucycsXG4gICAgJ1NwbGluZSBTYW5zIE1vbm8nLFxuICAgICdTcXVhZGEgT25lJyxcbiAgICAnU3F1YXJlIFBlZycsXG4gICAgJ1NyZWUgS3J1c2huYWRldmFyYXlhJyxcbiAgICAnU3JpcmFjaGEnLFxuICAgICdTcmlzYWtkaScsXG4gICAgJ1N0YWF0bGljaGVzJyxcbiAgICAnU3RhbGVtYXRlJyxcbiAgICAnU3RhbGluaXN0IE9uZScsXG4gICAgJ1N0YXJkb3MgU3RlbmNpbCcsXG4gICAgJ1N0aWNrJyxcbiAgICAnU3RpY2sgTm8gQmlsbHMnLFxuICAgICdTdGludCBVbHRyYSBDb25kZW5zZWQnLFxuICAgICdTdGludCBVbHRyYSBFeHBhbmRlZCcsXG4gICAgJ1N0b2tlJyxcbiAgICAnU3RyYWl0JyxcbiAgICAnU3R5bGUgU2NyaXB0JyxcbiAgICAnU3R5bGlzaCcsXG4gICAgJ1N1ZSBFbGxlbiBGcmFuY2lzY28nLFxuICAgICdTdWV6IE9uZScsXG4gICAgJ1N1bHBodXIgUG9pbnQnLFxuICAgICdTdW1hbmEnLFxuICAgICdTdW5mbG93ZXInLFxuICAgICdTdW5zaGluZXknLFxuICAgICdTdXBlcm1lcmNhZG8gT25lJyxcbiAgICAnU3VyYScsXG4gICAgJ1N1cmFubmEnLFxuICAgICdTdXJhdmFyYW0nLFxuICAgICdTdXdhbm5hcGh1bScsXG4gICAgJ1N3YW5reSBhbmQgTW9vIE1vbycsXG4gICAgJ1N5bmNvcGF0ZScsXG4gICAgJ1N5bmUnLFxuICAgICdTeW5lIE1vbm8nLFxuICAgICdTeW5lIFRhY3RpbGUnLFxuICAgICdUYWkgSGVyaXRhZ2UgUHJvJyxcbiAgICAnVGFqYXdhbCcsXG4gICAgJ1RhbmdlcmluZScsXG4gICAgJ1RhcGVzdHJ5JyxcbiAgICAnVGFwcm9tJyxcbiAgICAnVGF1cmknLFxuICAgICdUYXZpcmFqJyxcbiAgICAnVGVrbycsXG4gICAgJ1Rla3R1cicsXG4gICAgJ1RlbGV4JyxcbiAgICAnVGVuYWxpIFJhbWFrcmlzaG5hJyxcbiAgICAnVGVub3IgU2FucycsXG4gICAgJ1RleHQgTWUgT25lJyxcbiAgICAnVGV4dHVyaW5hJyxcbiAgICAnVGhhc2FkaXRoJyxcbiAgICAnVGhlIEdpcmwgTmV4dCBEb29yJyxcbiAgICAnVGhlIE5hdXRpZ2FsJyxcbiAgICAnVGllbm5lJyxcbiAgICAnVGlsbGFuYScsXG4gICAgJ1RpbHQgTmVvbicsXG4gICAgJ1RpbHQgUHJpc20nLFxuICAgICdUaWx0IFdhcnAnLFxuICAgICdUaW1tYW5hJyxcbiAgICAnVGlub3MnLFxuICAgICdUaXJvIEJhbmdsYScsXG4gICAgJ1Rpcm8gRGV2YW5hZ2FyaSBIaW5kaScsXG4gICAgJ1Rpcm8gRGV2YW5hZ2FyaSBNYXJhdGhpJyxcbiAgICAnVGlybyBEZXZhbmFnYXJpIFNhbnNrcml0JyxcbiAgICAnVGlybyBHdXJtdWtoaScsXG4gICAgJ1Rpcm8gS2FubmFkYScsXG4gICAgJ1Rpcm8gVGFtaWwnLFxuICAgICdUaXJvIFRlbHVndScsXG4gICAgJ1RpdGFuIE9uZScsXG4gICAgJ1RpdGlsbGl1bSBXZWInLFxuICAgICdUb21vcnJvdycsXG4gICAgJ1RvdXJuZXknLFxuICAgICdUcmFkZSBXaW5kcycsXG4gICAgJ1RyYWluIE9uZScsXG4gICAgJ1RyaXJvbmcnLFxuICAgICdUcmlzcGFjZScsXG4gICAgJ1Ryb2NjaGknLFxuICAgICdUcm9jaHV0JyxcbiAgICAnVHJ1Y3VsZW50YScsXG4gICAgJ1RyeWtrZXInLFxuICAgICdUc3VraW1pIFJvdW5kZWQnLFxuICAgICdUdWxwZW4gT25lJyxcbiAgICAnVHVycmV0IFJvYWQnLFxuICAgICdUd2lua2xlIFN0YXInLFxuICAgICdVYnVudHUnLFxuICAgICdVYnVudHUgQ29uZGVuc2VkJyxcbiAgICAnVWJ1bnR1IE1vbm8nLFxuICAgICdVY2hlbicsXG4gICAgJ1VsdHJhJyxcbiAgICAnVW5ib3VuZGVkJyxcbiAgICAnVW5jaWFsIEFudGlxdWEnLFxuICAgICdVbmRlcmRvZycsXG4gICAgJ1VuaWNhIE9uZScsXG4gICAgJ1VuaWZyYWt0dXJDb29rJyxcbiAgICAnVW5pZnJha3R1ck1hZ3VudGlhJyxcbiAgICAnVW5rZW1wdCcsXG4gICAgJ1VubG9jaycsXG4gICAgJ1VubmEnLFxuICAgICdVcGRvY2snLFxuICAgICdVcmJhbmlzdCcsXG4gICAgJ1ZUMzIzJyxcbiAgICAnVmFtcGlybyBPbmUnLFxuICAgICdWYXJlbGEnLFxuICAgICdWYXJlbGEgUm91bmQnLFxuICAgICdWYXJ0YScsXG4gICAgJ1Zhc3QgU2hhZG93JyxcbiAgICAnVmF6aXJtYXRuJyxcbiAgICAnVmVzcGVyIExpYnJlJyxcbiAgICAnVmlhb2RhIExpYnJlJyxcbiAgICAnVmliZXMnLFxuICAgICdWaWJ1cicsXG4gICAgJ1ZpY3RvciBNb25vJyxcbiAgICAnVmlkYWxva2EnLFxuICAgICdWaWdhJyxcbiAgICAnVmluYSBTYW5zJyxcbiAgICAnVm9jZXMnLFxuICAgICdWb2xraG92JyxcbiAgICAnVm9sbGtvcm4nLFxuICAgICdWb2xsa29ybiBTQycsXG4gICAgJ1ZvbHRhaXJlJyxcbiAgICAnVnVqYWhkYXkgU2NyaXB0JyxcbiAgICAnV2FpdGluZyBmb3IgdGhlIFN1bnJpc2UnLFxuICAgICdXYWxscG9ldCcsXG4gICAgJ1dhbHRlciBUdXJuY29hdCcsXG4gICAgJ1dhcm5lcycsXG4gICAgJ1dhdGVyIEJydXNoJyxcbiAgICAnV2F0ZXJmYWxsJyxcbiAgICAnV2F2ZWZvbnQnLFxuICAgICdXZWxsZmxlZXQnLFxuICAgICdXZW5keSBPbmUnLFxuICAgICdXaGlzcGVyJyxcbiAgICAnV2luZFNvbmcnLFxuICAgICdXaXJlIE9uZScsXG4gICAgJ1dpeCBNYWRlZm9yIERpc3BsYXknLFxuICAgICdXaXggTWFkZWZvciBUZXh0JyxcbiAgICAnV29yayBTYW5zJyxcbiAgICAnWGFuaCBNb25vJyxcbiAgICAnWWFsZGV2aScsXG4gICAgJ1lhbm9uZSBLYWZmZWVzYXR6JyxcbiAgICAnWWFudHJhbWFuYXYnLFxuICAgICdZYXRyYSBPbmUnLFxuICAgICdZZWxsb3d0YWlsJyxcbiAgICAnWWVvbiBTdW5nJyxcbiAgICAnWWVzZXZhIE9uZScsXG4gICAgJ1llc3RlcnllYXInLFxuICAgICdZb21vZ2knLFxuICAgICdZb3VuZyBTZXJpZicsXG4gICAgJ1lyc2EnLFxuICAgICdZc2FiZWF1JyxcbiAgICAnWXNhYmVhdSBJbmZhbnQnLFxuICAgICdZc2FiZWF1IE9mZmljZScsXG4gICAgJ1lzYWJlYXUgU0MnLFxuICAgICdZdWppIEJva3UnLFxuICAgICdZdWppIEhlbnRhaWdhbmEgQWthcmknLFxuICAgICdZdWppIEhlbnRhaWdhbmEgQWtlYm9ubycsXG4gICAgJ1l1amkgTWFpJyxcbiAgICAnWXVqaSBTeXVrdScsXG4gICAgJ1l1c2VpIE1hZ2ljJyxcbiAgICAnWkNPT0wgS3VhaUxlJyxcbiAgICAnWkNPT0wgUWluZ0tlIEh1YW5nWW91JyxcbiAgICAnWkNPT0wgWGlhb1dlaScsXG4gICAgJ1plbiBBbnRpcXVlJyxcbiAgICAnWmVuIEFudGlxdWUgU29mdCcsXG4gICAgJ1plbiBEb3RzJyxcbiAgICAnWmVuIEtha3UgR290aGljIEFudGlxdWUnLFxuICAgICdaZW4gS2FrdSBHb3RoaWMgTmV3JyxcbiAgICAnWmVuIEt1cmVuYWlkbycsXG4gICAgJ1plbiBMb29wJyxcbiAgICAnWmVuIE1hcnUgR290aGljJyxcbiAgICAnWmVuIE9sZCBNaW5jaG8nLFxuICAgICdaZW4gVG9reW8gWm9vJyxcbiAgICAnWmV5YWRhJyxcbiAgICAnWmhpIE1hbmcgWGluZycsXG4gICAgJ1ppbGxhIFNsYWInLFxuICAgICdaaWxsYSBTbGFiIEhpZ2hsaWdodCcsXG4gIF0ubWFwKChmKSA9PiBbZi5yZXBsYWNlQWxsKCcgJywgJy0nKS50b0xvd2VyQ2FzZSgpLCBmXSlcbik7XG5cbi8vIGFsbCBjb21iaW5hdGlvbnMgb2YgZm9udCB3ZWlnaHRzIGFuZCBzdHlsZXNcbi8vIEBzZWUgaHR0cHM6Ly9kZXZlbG9wZXJzLmdvb2dsZS5jb20vZm9udHMvZG9jcy9jc3MyI2FwaV91cmxfc3BlY2lmaWNhdGlvblxuY29uc3Qgc3R5bGVTdHJpbmcgPVxuICAnMCwxMDA7MCwyMDA7MCwzMDA7MCw0MDA7MCw1MDA7MCw2MDA7MCw3MDA7MCw4MDA7MCw5MDA7MSwxMDA7MSwyMDA7MSwzMDA7MSw0MDA7MSw1MDA7MSw2MDA7MSw3MDA7MSw4MDA7MSw5MDAnO1xuXG5jb25zdCBnZXRGb250VVJMID0gKGZvbnQ6IHN0cmluZykgPT4ge1xuICByZXR1cm4gYGh0dHBzOi8vZm9udHMuZ29vZ2xlYXBpcy5jb20vY3NzMj8ke2BmYW1pbHk9JHtmb250LnJlcGxhY2VBbGwoJyAnLCAnKycpfTppdGFsLHdnaHRAJHtzdHlsZVN0cmluZ31gfSZkaXNwbGF5PWJsb2NrYDtcbn07XG5cbmNvbnN0IGZvbnRCbGFja2xpc3QgPSBuZXcgU2V0KFtcbiAgJ3NhbnMnLFxuICAnc2VyaWYnLFxuICAnbW9ubycsXG4gICd0aGluJyxcbiAgJ2V4dHJhbGlnaHQnLFxuICAnbGlnaHQnLFxuICAnbm9ybWFsJyxcbiAgJ21lZGl1bScsXG4gICdzZW1pYm9sZCcsXG4gICdib2xkJyxcbiAgJ2V4dHJhYm9sZCcsXG4gICdib2xkZXInLFxuICAnYmxhY2snLFxuXSk7XG5cbmNvbnN0IGV4dHJhY3RGb250cyA9IChjb2RlOiBzdHJpbmcpID0+IHtcbiAgLy8gUmVndWxhciBleHByZXNzaW9uIHRvIG1hdGNoIGNsYXNzIG5hbWVzIHN0YXJ0aW5nIHdpdGggXCJmb250LVwiIHRoYXQgYXBwZWFyXG4gIC8vIGluc2lkZSBjbGFzcyBhdHRyaWJ1dGVzXG4gIGNvbnN0IFtmb250UmVnZXgxLCBmb250UmVnZXgyXSA9IFsvXFxiZm9udC0oPzpcXHcqKSg/Oi1cXHcqKSpcXGIvZywgL1xcYmZvbnRcXC1cXFsoPzpbXlxcXV0rKVxcXS9nXTtcblxuICAvLyBGaW5kIGFsbCBjbGFzcyBhdHRyaWJ1dGVzXG4gIGNvbnN0IGZvbnRzVXNlZCA9IG5ldyBTZXQ8c3RyaW5nPigpO1xuXG4gIC8vIEZvciBlYWNoIGNsYXNzIGF0dHJpYnV0ZSwgZXh0cmFjdCB0aGUgXCJmb250LVwiIHByZWZpeGVkIGNsYXNzZXNcbiAgY29uc3QgZm9udE1hdGNoZXMgPSBjb2RlLm1hdGNoKGZvbnRSZWdleDEpID8/IFtdO1xuICBmb3IgKGNvbnN0IGZvbnRDbGFzcyBvZiBmb250TWF0Y2hlcykge1xuICAgIGlmICghZm9udEJsYWNrbGlzdC5oYXMoZm9udENsYXNzKSkge1xuICAgICAgZm9udHNVc2VkLmFkZChmb250Q2xhc3MucmVwbGFjZSgnZm9udC0nLCAnJykpO1xuICAgIH1cbiAgfVxuICBjb25zdCBmYW1pbHlNYXRjaGVzID0gY29kZS5tYXRjaChmb250UmVnZXgyKSA/PyBbXTtcbiAgZm9yIChjb25zdCBmYW1pbHkgb2YgZmFtaWx5TWF0Y2hlcykge1xuICAgIC8vIEV4dHJhY3QgdGhlIGZvbnQgbmFtZSBmcm9tIHRoZSBtYXRjaFxuICAgIGNvbnN0IGZvbnROYW1lID0gZmFtaWx5XG4gICAgICAucmVwbGFjZUFsbCgnZm9udC1bJywgJycpXG4gICAgICAucmVwbGFjZUFsbCgnXScsICcnKVxuICAgICAgLnJlcGxhY2VBbGwoL1snXCJdL2csICcnKVxuICAgICAgLnJlcGxhY2VBbGwoL18vZywgJyAnKTtcbiAgICBpZiAoIWZvbnRCbGFja2xpc3QuaGFzKGZvbnROYW1lKSkge1xuICAgICAgZm9udHNVc2VkLmFkZChmb250TmFtZS50b0xvd2VyQ2FzZSgpLnJlcGxhY2VBbGwoJyAnLCAnLScpKTtcbiAgICB9XG4gIH1cblxuICBjb25zdCBmb250cyA9IFsuLi5mb250c1VzZWRdXG4gICAgLm1hcCgoZikgPT4gR09PR0xFX0ZPTlRTLmdldChmKSA/PyBudWxsKVxuICAgIC5maWx0ZXIoKGYpOiBmIGlzIHN0cmluZyA9PiBmICE9PSBudWxsKTtcbiAgcmV0dXJuIGZvbnRzLnNvcnQoKGEsIGIpID0+IGEubG9jYWxlQ29tcGFyZShiKSk7XG59O1xuXG4vLyBTdG9yZSBjb2xsZWN0ZWQgZm9udCBuYW1lc1xuY29uc3QgY29sbGVjdGVkRm9udHMgPSBuZXcgU2V0PHN0cmluZz4oKTtcblxuLy8gUmVzZXQgdGhlIGNvbGxlY3RlZCBmb250c1xuY29uc3QgcmVzZXQgPSAoKSA9PiB7XG4gIGNvbGxlY3RlZEZvbnRzLmNsZWFyKCk7XG59O1xuY29uc3QgY29sbGVjdEZvbnRzID0gYXN5bmMgKCkgPT4ge1xuICBjb25zdCBmaWxlcyA9IGF3YWl0IGZnKCdzcmMvKiovKi57anMsdHMsanN4LHRzeH0nKTtcbiAgY29uc3QgYWxsRm9udHMgPSBhd2FpdCBQcm9taXNlLmFsbChcbiAgICBmaWxlcy5tYXAoYXN5bmMgKGZpbGUpID0+IHtcbiAgICAgIGNvbnN0IGNvZGUgPSBhd2FpdCBmcy5wcm9taXNlcy5yZWFkRmlsZShmaWxlLCAndXRmLTgnKTtcbiAgICAgIHJldHVybiBleHRyYWN0Rm9udHMoY29kZSk7XG4gICAgfSlcbiAgKTtcbiAgZm9yIChjb25zdCBmb250IG9mIGFsbEZvbnRzLmZsYXQoKSkge1xuICAgIGNvbGxlY3RlZEZvbnRzLmFkZChmb250KTtcbiAgfVxufTtcblxuZXhwb3J0IGZ1bmN0aW9uIGxvYWRGb250c0Zyb21UYWlsd2luZFNvdXJjZSgpOiBQbHVnaW5PcHRpb24ge1xuICByZXR1cm4gW1xuICAgIHtcbiAgICAgIG5hbWU6ICdsb2FkLWZvbnRzLWZyb20tdGFpbHdpbmQtc291cmNlJyxcbiAgICAgIGVuZm9yY2U6ICdwcmUnLFxuICAgICAgYXN5bmMgYnVpbGRTdGFydCgpIHtcbiAgICAgICAgcmVzZXQoKTtcbiAgICAgICAgYXdhaXQgY29sbGVjdEZvbnRzKCk7XG4gICAgICB9LFxuICAgICAgdHJhbnNmb3JtKGNvZGUsIGlkKSB7XG4gICAgICAgIGlmICghL1xcLihbY21dP1tqdF1zeCkkLy50ZXN0KGlkKSkge1xuICAgICAgICAgIHJldHVybiBudWxsO1xuICAgICAgICB9XG4gICAgICAgIGNvbnN0IGZvbnRzID0gZXh0cmFjdEZvbnRzKGNvZGUpO1xuICAgICAgICBmb3IgKGNvbnN0IGZvbnQgb2YgZm9udHMpIHtcbiAgICAgICAgICBjb2xsZWN0ZWRGb250cy5hZGQoZm9udCk7XG4gICAgICAgIH1cbiAgICAgICAgcmV0dXJuIG51bGw7XG4gICAgICB9LFxuICAgIH0sXG4gICAge1xuICAgICAgbmFtZTogJ2FkZC1mb250cy10by1yb290JyxcbiAgICAgIGVuZm9yY2U6ICdwb3N0JyxcbiAgICAgIHJlc29sdmVJZChpZCkge1xuICAgICAgICBpZiAoaWQgPT09ICd2aXJ0dWFsOmxvYWQtZm9udHMuanN4JykgcmV0dXJuIGlkO1xuICAgICAgfSxcbiAgICAgIGxvYWQoaWQpIHtcbiAgICAgICAgaWYgKGlkID09PSAndmlydHVhbDpsb2FkLWZvbnRzLmpzeCcpIHtcbiAgICAgICAgICBjb25zdCBjb2RlID0gYFxuICAgICAgZXhwb3J0IGZ1bmN0aW9uIExvYWRGb250cygpIHtcbiAgICAgICAgcmV0dXJuIChcbiAgICAgICAgICA8PlxuICAgICAgICAgICAgJHtbLi4uY29sbGVjdGVkRm9udHNdXG4gICAgICAgICAgICAgIC5tYXAoKGZvbnQpID0+IHtcbiAgICAgICAgICAgICAgICByZXR1cm4gYDxsaW5rIHJlbD1cInN0eWxlc2hlZXRcIiBocmVmPVwiJHtnZXRGb250VVJMKGZvbnQpfVwiIC8+YDtcbiAgICAgICAgICAgICAgfSlcbiAgICAgICAgICAgICAgLmpvaW4oJ1xcbicpfVxuICAgICAgICAgIDwvPlxuICAgICAgICApO1xuICAgICAgfVxuICAgICAgZXhwb3J0IGRlZmF1bHQgTG9hZEZvbnRzO1xuICAgIGA7XG4gICAgICAgICAgcmV0dXJuIGNvZGU7XG4gICAgICAgIH1cbiAgICAgIH0sXG4gICAgICBhc3luYyBoYW5kbGVIb3RVcGRhdGUoeyBmaWxlLCBzZXJ2ZXIsIG1vZHVsZXMgfSkge1xuICAgICAgICBjb25zdCBmb250c0JlZm9yZSA9IG5ldyBTZXQoY29sbGVjdGVkRm9udHMpO1xuICAgICAgICBhd2FpdCBjb2xsZWN0Rm9udHMoKTtcbiAgICAgICAgY29uc3QgZm9udHNBZnRlciA9IG5ldyBTZXQoY29sbGVjdGVkRm9udHMpO1xuICAgICAgICBpZiAoXG4gICAgICAgICAgZm9udHNCZWZvcmUuc2l6ZSA9PT0gZm9udHNBZnRlci5zaXplICYmXG4gICAgICAgICAgWy4uLmZvbnRzQmVmb3JlXS5ldmVyeSgoZikgPT4gZm9udHNBZnRlci5oYXMoZikpXG4gICAgICAgICkge1xuICAgICAgICAgIHJldHVybjtcbiAgICAgICAgfVxuICAgICAgICBjb25zdCB2aXJ0dWFsTW9kdWxlSWQgPSAndmlydHVhbDpsb2FkLWZvbnRzLmpzeCc7XG4gICAgICAgIGNvbnN0IG1vZCA9IHNlcnZlci5tb2R1bGVHcmFwaC5nZXRNb2R1bGVCeUlkKHZpcnR1YWxNb2R1bGVJZCk7XG4gICAgICAgIGlmICghbW9kKSB7XG4gICAgICAgICAgcmV0dXJuO1xuICAgICAgICB9XG4gICAgICAgIHNlcnZlci5yZWxvYWRNb2R1bGUobW9kKTtcbiAgICAgIH0sXG4gICAgfSxcbiAgXTtcbn1cbiIsICJjb25zdCBfX3ZpdGVfaW5qZWN0ZWRfb3JpZ2luYWxfZGlybmFtZSA9IFwiL1VzZXJzL2phY2tsdS9Eb2N1bWVudHMvdHJ1a2lxL3RydWtpcS9hcHBzL3dlYi9wbHVnaW5zXCI7Y29uc3QgX192aXRlX2luamVjdGVkX29yaWdpbmFsX2ZpbGVuYW1lID0gXCIvVXNlcnMvamFja2x1L0RvY3VtZW50cy90cnVraXEvdHJ1a2lxL2FwcHMvd2ViL3BsdWdpbnMvbmV4dFB1YmxpY1Byb2Nlc3NFbnYudHNcIjtjb25zdCBfX3ZpdGVfaW5qZWN0ZWRfb3JpZ2luYWxfaW1wb3J0X21ldGFfdXJsID0gXCJmaWxlOi8vL1VzZXJzL2phY2tsdS9Eb2N1bWVudHMvdHJ1a2lxL3RydWtpcS9hcHBzL3dlYi9wbHVnaW5zL25leHRQdWJsaWNQcm9jZXNzRW52LnRzXCI7aW1wb3J0IHsgdHlwZSBQbHVnaW4sIGxvYWRFbnYgfSBmcm9tICd2aXRlJztcblxuLyoqXG4gKiBNYWtlcyBgcHJvY2Vzcy5lbnZgIHNhZmUgb24gdGhlICoqY2xpZW50Kiogb25seS5cbiAqICAgXHUyMDIyIE5FWFRfUFVCTElDXyoga2V5cyBnZXQgdGhlaXIgbGl0ZXJhbCB2YWx1ZXMuXG4gKiAgIFx1MjAyMiBFdmVyeSBvdGhlciBrZXkgcmV0dXJucyBgdW5kZWZpbmVkYC5cbiAqIFNlcnZlciAvIFNTUiBjb2RlIGlzIHVudG91Y2hlZC5cbiAqL1xuZXhwb3J0IGZ1bmN0aW9uIG5leHRQdWJsaWNQcm9jZXNzRW52KCk6IFBsdWdpbiB7XG4gIGNvbnN0IHB1YmxpY0VudiA9IGxvYWRFbnYoXG4gICAgcHJvY2Vzcy5lbnYuTk9ERV9FTlYgPz8gJ2RldmVsb3BtZW50JyxcbiAgICBwcm9jZXNzLmN3ZCgpLFxuICAgICdORVhUX1BVQkxJQ18nLFxuICApO1xuXG4gIGNvbnN0IHN0dWIgPSBgXG5pZiAodHlwZW9mIHdpbmRvdyAhPT0gJ3VuZGVmaW5lZCcpIHtcbiAgY29uc3QgJHB1YmxpYyA9ICR7SlNPTi5zdHJpbmdpZnkocHVibGljRW52KX07XG4gIGdsb2JhbFRoaXMucHJvY2VzcyA/Pz0ge307XG4gIC8vIFByZXNlcnZlIGFueSBlbnYgdmFycyBzZXQgYnkgb3RoZXIgbGlicmFyaWVzXG4gIGNvbnN0IGJhc2UgPSBnbG9iYWxUaGlzLnByb2Nlc3MuZW52ID8/IHt9O1xuICBnbG9iYWxUaGlzLnByb2Nlc3MuZW52ID0gbmV3IFByb3h5KE9iamVjdC5hc3NpZ24oe30sICRwdWJsaWMsIGJhc2UpLCB7XG4gICAgZ2V0KHQsIHApIHsgcmV0dXJuIHAgaW4gdCA/IHRbcF0gOiB1bmRlZmluZWQ7IH0sXG4gICAgaGFzKCkgeyByZXR1cm4gdHJ1ZTsgfVxuICB9KTtcbn1cbmA7XG5cbiAgcmV0dXJuIHtcbiAgICBuYW1lOiAndml0ZTpuZXh0LXB1YmxpYy1wcm9jZXNzLWVudicsXG4gICAgZW5mb3JjZTogJ3Bvc3QnLFxuXG4gICAgLyoqIEluamVjdCB0aGUgc3R1YiBhdCB0aGUgdG9wIG9mIGV2ZXJ5IEpTL1RTIG1vZHVsZSBjb21waWxlZCBmb3IgdGhlIGJyb3dzZXIuICovXG4gICAgdHJhbnNmb3JtKGNvZGUsIGlkLCBvcHRzKSB7XG4gICAgICBpZiAob3B0cz8uc3NyKSByZXR1cm4gbnVsbDsgICAgICAgICAgICAgICAgICAgICAgICAgIC8vIHNlcnZlci9TU1IgYnVpbGQgXHUyMTkyIGxlYXZlIHVudG91Y2hlZFxuICAgICAgaWYgKCEvXFwuW2NtXT9banRdc3g/JC8udGVzdChpZCkpIHJldHVybiBudWxsOyAgLy8gaWdub3JlIG5vbi1KUyBtb2R1bGVzXG4gICAgICBpZiAoY29kZS5pbmNsdWRlcygnZ2xvYmFsVGhpcy5wcm9jZXNzID8/PScpKSByZXR1cm4gbnVsbDsgLy8gYWxyZWFkeSBpbmplY3RlZFxuICAgICAgcmV0dXJuIHsgY29kZTogc3R1YiArIGNvZGUsIG1hcDogbnVsbCB9O1xuICAgIH0sXG4gIH07XG59XG5cbiIsICJjb25zdCBfX3ZpdGVfaW5qZWN0ZWRfb3JpZ2luYWxfZGlybmFtZSA9IFwiL1VzZXJzL2phY2tsdS9Eb2N1bWVudHMvdHJ1a2lxL3RydWtpcS9hcHBzL3dlYi9wbHVnaW5zXCI7Y29uc3QgX192aXRlX2luamVjdGVkX29yaWdpbmFsX2ZpbGVuYW1lID0gXCIvVXNlcnMvamFja2x1L0RvY3VtZW50cy90cnVraXEvdHJ1a2lxL2FwcHMvd2ViL3BsdWdpbnMvcmVzdGFydC50c1wiO2NvbnN0IF9fdml0ZV9pbmplY3RlZF9vcmlnaW5hbF9pbXBvcnRfbWV0YV91cmwgPSBcImZpbGU6Ly8vVXNlcnMvamFja2x1L0RvY3VtZW50cy90cnVraXEvdHJ1a2lxL2FwcHMvd2ViL3BsdWdpbnMvcmVzdGFydC50c1wiO2ltcG9ydCBwYXRoIGZyb20gJ25vZGU6cGF0aCc7XG5pbXBvcnQgcHJvY2VzcyBmcm9tICdub2RlOnByb2Nlc3MnO1xuaW1wb3J0IG1pY3JvbWF0Y2ggZnJvbSAnbWljcm9tYXRjaCc7XG5pbXBvcnQgdHlwZSB7IFBsdWdpbiB9IGZyb20gJ3ZpdGUnO1xuXG5leHBvcnQgaW50ZXJmYWNlIFZpdGVQbHVnaW5SZXN0YXJ0T3B0aW9ucyB7XG5cdC8qKlxuXHQgKiBFbmFibGUgZ2xvYiBzdXBwb3J0IGZvciB3YXRjaGVyIChpdCdzIGRpc2FibGVkIGJ5IFZpdGUsIGJ1dCBhZGQgdGhpcyBwbHVnaW4gd2lsbCB0dXJuIGl0IG9uIGJ5IGRlZmF1bHQpXG5cdCAqXG5cdCAqIEBkZWZhdWx0IHRydWVcblx0ICovXG5cdGdsb2I/OiBib29sZWFuO1xuXHQvKipcblx0ICogQGRlZmF1bHQgNTAwXG5cdCAqL1xuXHRkZWxheT86IG51bWJlcjtcblx0LyoqXG5cdCAqIEFycmF5IG9mIGZpbGVzIHRvIHdhdGNoLCBjaGFuZ2VzIHRvIHRob3NlIGZpbGUgd2lsbCB0cmlnZ2VyIGEgc2VydmVyIHJlc3RhcnRcblx0ICovXG5cdHJlc3RhcnQ/OiBzdHJpbmcgfCBzdHJpbmdbXTtcblx0LyoqXG5cdCAqIEFycmF5IG9mIGZpbGVzIHRvIHdhdGNoLCBjaGFuZ2VzIHRvIHRob3NlIGZpbGUgd2lsbCB0cmlnZ2VyIGEgY2xpZW50IGZ1bGwgcGFnZSByZWxvYWRcblx0ICovXG5cdHJlbG9hZD86IHN0cmluZyB8IHN0cmluZ1tdO1xufVxuXG5sZXQgaSA9IDA7XG5cbmZ1bmN0aW9uIHRvQXJyYXk8VD4oYXJyOiBUIHwgVFtdIHwgdW5kZWZpbmVkKTogVFtdIHtcblx0aWYgKCFhcnIpIHJldHVybiBbXTtcblx0aWYgKEFycmF5LmlzQXJyYXkoYXJyKSkgcmV0dXJuIGFycjtcblx0cmV0dXJuIFthcnJdO1xufVxuXG5leHBvcnQgZnVuY3Rpb24gcmVzdGFydChvcHRpb25zOiBWaXRlUGx1Z2luUmVzdGFydE9wdGlvbnMgPSB7fSk6IFBsdWdpbiB7XG5cdGNvbnN0IHsgZGVsYXkgPSA1MDAsIGdsb2I6IGVuYWJsZUdsb2IgPSB0cnVlIH0gPSBvcHRpb25zO1xuXG5cdGxldCByb290ID0gcHJvY2Vzcy5jd2QoKTtcblx0bGV0IHJlbG9hZEdsb2JzOiBzdHJpbmdbXSA9IFtdO1xuXHRsZXQgcmVzdGFydEdsb2JzOiBzdHJpbmdbXSA9IFtdO1xuXG5cdGxldCB0aW1lclN0YXRlID0gJ3JlbG9hZCc7XG5cdGxldCB0aW1lcjogUmV0dXJuVHlwZTx0eXBlb2Ygc2V0VGltZW91dD4gfCB1bmRlZmluZWQ7XG5cblx0ZnVuY3Rpb24gY2xlYXIoKSB7XG5cdFx0Y2xlYXJUaW1lb3V0KHRpbWVyKTtcblx0fVxuXHRmdW5jdGlvbiBzY2hlZHVsZShmbjogKCkgPT4gdm9pZCkge1xuXHRcdGNsZWFyKCk7XG5cdFx0dGltZXIgPSBzZXRUaW1lb3V0KGZuLCBkZWxheSk7XG5cdH1cblxuXHRyZXR1cm4ge1xuXHRcdG5hbWU6IGB2aXRlLXBsdWdpbi1yZXN0YXJ0OiR7aSsrfWAsXG5cdFx0YXBwbHk6ICdzZXJ2ZScsXG5cdFx0Y29uZmlnKGMpIHtcblx0XHRcdGlmICghZW5hYmxlR2xvYikgcmV0dXJuO1xuXHRcdFx0aWYgKCFjLnNlcnZlcikgYy5zZXJ2ZXIgPSB7fTtcblx0XHRcdGlmICghYy5zZXJ2ZXIud2F0Y2gpIGMuc2VydmVyLndhdGNoID0ge307XG5cdFx0fSxcblx0XHRjb25maWdSZXNvbHZlZChjb25maWcpIHtcblx0XHRcdC8vIGZhbW91cyBsYXN0IHdvcmRzLCBidXQgdGhpcyAqYXBwZWFycyogdG8gYWx3YXlzIGJlIGFuIGFic29sdXRlIHBhdGhcblx0XHRcdC8vIHdpdGggYWxsIHNsYXNoZXMgbm9ybWFsaXplZCB0byBmb3J3YXJkIHNsYXNoZXMgYC9gLiB0aGlzIGlzIGNvbXBhdGlibGVcblx0XHRcdC8vIHdpdGggcGF0aC5wb3NpeC5qb2luLCBzbyB3ZSBjYW4gdXNlIGl0IHRvIG1ha2UgYW4gYWJzb2x1dGUgcGF0aCBnbG9iXG5cdFx0XHRyb290ID0gY29uZmlnLnJvb3Q7XG5cblx0XHRcdHJlc3RhcnRHbG9icyA9IHRvQXJyYXkob3B0aW9ucy5yZXN0YXJ0KS5tYXAoKGkpID0+XG5cdFx0XHRcdHBhdGgucG9zaXguam9pbihyb290LCBpKVxuXHRcdFx0KTtcblx0XHRcdHJlbG9hZEdsb2JzID0gdG9BcnJheShvcHRpb25zLnJlbG9hZCkubWFwKChpKSA9PlxuXHRcdFx0XHRwYXRoLnBvc2l4LmpvaW4ocm9vdCwgaSlcblx0XHRcdCk7XG5cdFx0fSxcblx0XHRjb25maWd1cmVTZXJ2ZXIoc2VydmVyKSB7XG5cdFx0XHRzZXJ2ZXIud2F0Y2hlci5hZGQoWy4uLnJlc3RhcnRHbG9icywgLi4ucmVsb2FkR2xvYnNdKTtcblx0XHRcdHNlcnZlci53YXRjaGVyLm9uKCdhZGQnLCBoYW5kbGVGaWxlQ2hhbmdlKTtcblx0XHRcdHNlcnZlci53YXRjaGVyLm9uKCd1bmxpbmsnLCBoYW5kbGVGaWxlQ2hhbmdlKTtcblxuXHRcdFx0ZnVuY3Rpb24gaGFuZGxlRmlsZUNoYW5nZShmaWxlOiBzdHJpbmcpIHtcblx0XHRcdFx0aWYgKG1pY3JvbWF0Y2guaXNNYXRjaChmaWxlLCByZXN0YXJ0R2xvYnMpKSB7XG5cdFx0XHRcdFx0dGltZXJTdGF0ZSA9ICdyZXN0YXJ0Jztcblx0XHRcdFx0XHRjb25zb2xlLmxvZygnRmlsZSBjaGFuZ2VkLCBzY2hlZHVsaW5nIHJlc3RhcnQ6JywgZmlsZSk7XG5cdFx0XHRcdFx0c2NoZWR1bGUoKCkgPT4ge1xuXHRcdFx0XHRcdFx0c2VydmVyLnJlc3RhcnQoKTtcblx0XHRcdFx0XHR9KTtcblx0XHRcdFx0fSBlbHNlIGlmIChcblx0XHRcdFx0XHRtaWNyb21hdGNoLmlzTWF0Y2goZmlsZSwgcmVsb2FkR2xvYnMpICYmXG5cdFx0XHRcdFx0dGltZXJTdGF0ZSAhPT0gJ3Jlc3RhcnQnXG5cdFx0XHRcdCkge1xuXHRcdFx0XHRcdHRpbWVyU3RhdGUgPSAncmVsb2FkJztcblx0XHRcdFx0XHRjb25zb2xlLmxvZygnRmlsZSBjaGFuZ2VkLCBzY2hlZHVsaW5nIHJlbG9hZDonLCBmaWxlKTtcblx0XHRcdFx0XHRzY2hlZHVsZSgoKSA9PiB7XG5cdFx0XHRcdFx0XHRzZXJ2ZXIud3Muc2VuZCh7IHR5cGU6ICdmdWxsLXJlbG9hZCcgfSk7XG5cdFx0XHRcdFx0XHR0aW1lclN0YXRlID0gJyc7XG5cdFx0XHRcdFx0fSk7XG5cdFx0XHRcdH1cblx0XHRcdH1cblx0XHR9LFxuXHR9O1xufVxuIiwgImNvbnN0IF9fdml0ZV9pbmplY3RlZF9vcmlnaW5hbF9kaXJuYW1lID0gXCIvVXNlcnMvamFja2x1L0RvY3VtZW50cy90cnVraXEvdHJ1a2lxL2FwcHMvd2ViL3BsdWdpbnNcIjtjb25zdCBfX3ZpdGVfaW5qZWN0ZWRfb3JpZ2luYWxfZmlsZW5hbWUgPSBcIi9Vc2Vycy9qYWNrbHUvRG9jdW1lbnRzL3RydWtpcS90cnVraXEvYXBwcy93ZWIvcGx1Z2lucy9yZXN0YXJ0RW52RmlsZUNoYW5nZS50c1wiO2NvbnN0IF9fdml0ZV9pbmplY3RlZF9vcmlnaW5hbF9pbXBvcnRfbWV0YV91cmwgPSBcImZpbGU6Ly8vVXNlcnMvamFja2x1L0RvY3VtZW50cy90cnVraXEvdHJ1a2lxL2FwcHMvd2ViL3BsdWdpbnMvcmVzdGFydEVudkZpbGVDaGFuZ2UudHNcIjtpbXBvcnQgdHlwZSB7IFBsdWdpbiB9IGZyb20gJ3ZpdGUnO1xuaW1wb3J0IHBhdGggZnJvbSAnbm9kZTpwYXRoJztcbmltcG9ydCBmcyBmcm9tICdub2RlOmZzJztcblxuXG5leHBvcnQgZnVuY3Rpb24gcmVzdGFydEVudkZpbGVDaGFuZ2UoKTogUGx1Z2luIHtcbiAgcmV0dXJuIHtcbiAgICBuYW1lOiAnd2F0Y2gtZW52LWFuZC1leGl0JyxcbiAgICBjb25maWcoY29uZmlnLCBlbnYpIHtcbiAgICAgIGNvbnN0IHJvb3QgPSBjb25maWcucm9vdCB8fCBwcm9jZXNzLmN3ZCgpO1xuICAgICAgY29uc3QgbW9kZSA9IGVudi5tb2RlIHx8ICdkZXZlbG9wbWVudCc7XG5cbiAgICAgIGNvbnN0IGZpbGVzVG9XYXRjaCA9IFtcbiAgICAgICAgJy5lbnYnLFxuICAgICAgICAnLmVudi5sb2NhbCcsXG4gICAgICAgIGAuZW52LiR7bW9kZX1gLFxuICAgICAgICBgLmVudi4ke21vZGV9LmxvY2FsYCxcbiAgICAgIF1cbiAgICAgICAgLm1hcCgoZikgPT4gcGF0aC5yZXNvbHZlKHJvb3QsIGYpKVxuICAgICAgICAuZmlsdGVyKChmaWxlKSA9PiBmcy5leGlzdHNTeW5jKGZpbGUpKTtcblxuICAgICAgZm9yIChjb25zdCBmaWxlIG9mIGZpbGVzVG9XYXRjaCkge1xuICAgICAgICBmcy53YXRjaChmaWxlLCB7IHBlcnNpc3RlbnQ6IGZhbHNlIH0sICgpID0+IHtcbiAgICAgICAgICBjb25zb2xlLmxvZyhgW3ZpdGVdIERldGVjdGVkIGNoYW5nZSBpbiAke3BhdGguYmFzZW5hbWUoZmlsZSl9LiBFeGl0aW5nIGZvciByZXN0YXJ0Li4uYCk7XG4gICAgICAgICAgcHJvY2Vzcy5leGl0KDApO1xuICAgICAgICB9KTtcbiAgICAgIH1cbiAgICB9LFxuICB9O1xufVxuIl0sCiAgIm1hcHBpbmdzIjogIjtBQUE0VCxPQUFPQSxXQUFVO0FBQzdVLFNBQVMsbUJBQW1CO0FBQzVCLFNBQVMsNkJBQTZCO0FBQ3RDLFNBQVMsb0JBQW9CO0FBQzdCLE9BQU9DLFlBQVc7QUFDbEIsT0FBTyxtQkFBbUI7OztBQ0w0VCxZQUFZLFdBQVc7QUFNN1csU0FBUyxrQkFBa0I7QUFDM0IsU0FBUyxNQUFNLE1BQWMsS0FBb0M7QUFDL0QsU0FBTyxVQUFVLFdBQVcsTUFBTSxFQUMvQixPQUFPLEdBQUcsSUFBSSxJQUFJLElBQUksSUFBSSxJQUFJLElBQUksR0FBRyxFQUFFLEVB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QUEsRUFJMUI7QUFDRjs7O0FDaExvWCxPQUE4QztBQUVsYSxPQUFPQyxTQUFRO0FBQ2YsT0FBTyxRQUFRO0FBRWYsSUFBTSxlQUFlLElBQUk7QUFBQSxFQUN2QjtBQUFBLElBQ0U7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFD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QixhQUFhO0FBQUEsSUFDYixZQUFZO0FBQUEsSUFDWixjQUFjO0FBQUEsSUFDZCxRQUFRO0FBQUEsSUFDUixvQkFBb0I7QUFBQSxFQUN0QjtBQUFBLEVBQ0EsU0FBUztBQUFBLElBQ1AsT0FBTztBQUFBLE1BQ0wsUUFBUTtBQUFBLE1BQ1IsY0FBYztBQUFBLE1BQ2QsUUFBUUMsTUFBSyxRQUFRQyxtQ0FBVyx1QkFBdUI7QUFBQSxNQUN2RCxzQkFBc0I7QUFBQSxNQUN0QixnQkFBZ0JELE1BQUssUUFBUUMsbUNBQVcsNkJBQTZCO0FBQUEsTUFDckUsS0FBS0QsTUFBSyxRQUFRQyxtQ0FBVyxLQUFLO0FBQUEsSUFDcEM7QUFBQSxJQUNBLFFBQVEsQ0FBQyxTQUFTLFdBQVc7QUFBQSxFQUMvQjtBQUFBLEVBQ0EsYUFBYTtBQUFBLEVBQ2IsUUFBUTtBQUFBLElBQ04sY0FBYztBQUFBLElBQ2QsTUFBTTtBQUFBLElBQ04sTUFBTTtBQUFBLElBQ04sS0FBSztBQUFBLE1BQ0gsU0FBUztBQUFBLElBQ1g7QUFBQSxJQUNBLFFBQVE7QUFBQSxNQUNOLGFBQWEsQ0FBQyxrQkFBa0Isc0JBQXNCLHFCQUFxQjtBQUFBLElBQzdFO0FBQUEsRUFDRjtBQUNGLENBQUM7IiwKICAibmFtZXMiOiBbInBhdGgiLCAiYmFiZWwiLCAicGF0aCIsICJwYXRoIiwgIl9fdml0ZV9pbmplY3RlZF9vcmlnaW5hbF9kaXJuYW1lIiwgInBhdGgiLCAiX192aXRlX2luamVjdGVkX29yaWdpbmFsX2Rpcm5hbWUiLCAiaSIsICJmcyIsICJmcyIsICJwYXRoIiwgInByb2Nlc3MiLCAicHJvY2VzcyIsICJpIiwgInBhdGgiLCAicGF0aCIsICJmcyIsICJwYXRoIiwgImZzIiwgIl9fdml0ZV9pbmplY3RlZF9vcmlnaW5hbF9kaXJuYW1lIiwgImJhYmVsIiwgInBhdGgiLCAiX192aXRlX2luamVjdGVkX29yaWdpbmFsX2Rpcm5hbWUiXQp9Cg==
