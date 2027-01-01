---
id: paid-calls-shared
risk: review
stacks: [ai]
rule: rules/13-ai.md#keeping-a-paid-answer
---

Copy `server/system/shared-call.ts` and its test from the package's `templates/backend`, unless the project has them. Then
find every paid call whose answer is kept in a cache: a scan, an enrichment, a description, a price.

```bash
grep -rnE 'callGemini|generateContent|WithCache|findCached|cacheHit' server --include='*.ts' | grep -v test
```

For each, `sharedCalls` goes **around** the reading of the cache and the call, so that the second request never looks
in a cache still empty. Its key holds all that changes the answer: the content, the language, the note, each option. A
key that forgets one gives a reader the answer of another question. The request that waited (`joined`) is reported as
served by the cache: no quota taken, no paid step counted. A failure is not kept. A call already guarded, or whose
answer depends on the reader, is left and named in the pull request.

Nothing is stored, and what was counted twice before is not corrected. Two instances still pay one call each.

Verify, per call: two identical requests at the same moment make one call to the model and count once; another language
or another note makes its own.
