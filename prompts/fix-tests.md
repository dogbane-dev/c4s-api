Run tests with `bun run test` and fix any failures that fall into the following categories:

If there is a match snapshot assertion failing and the only update is something minor such as a changed url, or a category or performer being updated, then simply update the snapshot for that test.

If there is validation errors with a schema, such as output below:

```
Validation Errors (3):
 ✖ Invalid input: expected string, received null
   → at meta.author
 ✖ Invalid input: expected string, received null
   → at meta.engine
 ✖ Invalid input: expected string, received null
   → at meta.revision
```

Then you will have to determine the schema in question and go update it so the test can pass. In this case, these fields should all be nullable.