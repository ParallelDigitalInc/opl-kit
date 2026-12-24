await import(`./flow.js${new URL(import.meta.url).search}`); // ?v= in index.html: a refresh always loads the latest
