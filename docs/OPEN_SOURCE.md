# Community source scope

Public repository: [Giang0613/mam-han-ngu](https://github.com/Giang0613/mam-han-ngu).

**Experimental preview · Bản thử nghiệm.** The public repository contains
application code and independent vocabulary, dictionary, handwriting and Shadowing
resources. Supplied HSK 1 book content and its processing tools have been withdrawn.
See [resource scope](RESOURCE_SOURCES.md) and [notices](../THIRD_PARTY_NOTICES.md).

Prepare public updates with the source exporter below. It creates a community
checkout that excludes withdrawn book content, learner data, credentials and
generated files while retaining the source and resources covered by this scope.

The source exporter creates a new directory, excludes withdrawn book paths and
private/generated files, and never reads or copies learner databases:

    node scripts/export-open-source.mjs --output /absolute/path/to/new-community-source

EXPORT-MANIFEST.json records included source/resource hashes and zero book PDFs,
reference PDFs and page images. Vocabulary translation catalogs are renamed to
vocabulary-examples.en.json and vocabulary-example-overrides.en.json.
Run node scripts/verify-community.mjs within an actual export to verify its manifest.
Personal databases, saved drafts/history, recordings, credentials, caches,
installed dependencies, builds and downloaded model files stay excluded.
