const CYRILLIC = /[А-Яа-яЁё]/;
const TRANSLATABLE_ATTRIBUTES = new Set(["aria-label", "aria-description", "title", "alt", "placeholder"]);

module.exports = function starlitRenderI18n({ types: t }) {
  function helperFor(path, state, exportName = "localizeValue") {
    state.starlitLocalizerIds ??= {};
    if (state.starlitLocalizerIds[exportName]) {
      return state.starlitLocalizerIds[exportName];
    }

    const program = path.findParent((candidate) => candidate.isProgram());
    const identifier = program.scope.generateUidIdentifier(exportName);
    program.unshiftContainer(
      "body",
      t.importDeclaration(
        [t.importSpecifier(identifier, t.identifier(exportName))],
        t.stringLiteral("@/i18n/domTranslation")
      )
    );
    state.starlitLocalizerIds[exportName] = identifier;
    return identifier;
  }

  function localize(path, state, expression) {
    const helper = helperFor(path, state);
    if (t.isCallExpression(expression) && t.isIdentifier(expression.callee, { name: helper.name })) {
      return expression;
    }
    return t.callExpression(t.cloneNode(helper), [expression]);
  }

  function localizeTemplateLiteral(path, state) {
    if (path.parentPath.isTaggedTemplateExpression()) {
      return;
    }
    const source = state.file.code;
    const start = path.node.start;
    const end = path.node.end;
    if (typeof start !== "number" || typeof end !== "number") {
      return;
    }
    const pattern = source
      .slice(start + 1, end - 1)
      .replace(/\\n/g, " ")
      .replace(/\\r/g, " ")
      .replace(/\s+/g, " ")
      .trim();
    if (!CYRILLIC.test(pattern)) {
      return;
    }

    const helper = helperFor(path, state, "localizeTemplate");
    const segments = path.node.quasis.map((quasi) => t.stringLiteral(quasi.value.cooked ?? quasi.value.raw));
    const values = path.node.expressions.map((expression) => t.cloneNode(expression, true));
    path.replaceWith(
      t.callExpression(t.cloneNode(helper), [
        t.stringLiteral(pattern),
        t.arrayExpression(segments),
        t.arrayExpression(values)
      ])
    );
    path.skip();
  }

  function localizeTemplatesInExpression(path, state) {
    if (path.isTemplateLiteral()) {
      localizeTemplateLiteral(path, state);
      return;
    }
    path.traverse({
      TemplateLiteral(templatePath) {
        localizeTemplateLiteral(templatePath, state);
      }
    });
  }

  function localizeJsxText(path, state) {
    if (!CYRILLIC.test(path.node.value)) {
      return;
    }
    path.replaceWith(t.jsxExpressionContainer(localize(path, state, t.stringLiteral(path.node.value))));
    path.skip();
  }

  function expressionContainsJsx(path) {
    if (path.isJSXElement() || path.isJSXFragment()) {
      return true;
    }
    let found = false;
    path.traverse({
      JSXElement(nestedPath) {
        found = true;
        nestedPath.stop();
      },
      JSXFragment(nestedPath) {
        found = true;
        nestedPath.stop();
      }
    });
    return found;
  }

  function localizeJsxExpression(path, state) {
    if (path.parentPath.isJSXAttribute() || t.isJSXEmptyExpression(path.node.expression)) {
      return;
    }
    const expressionPath = path.get("expression");
    localizeTemplatesInExpression(expressionPath, state);
    // Conditions and map callbacks often contain complete JSX subtrees. The
    // React elements themselves are not strings, so wrapping that outer value
    // is ineffective and can prevent Babel from visiting the actual labels.
    if (expressionContainsJsx(expressionPath)) {
      return;
    }
    path.node.expression = localize(path, state, path.node.expression);
    path.skip();
  }

  function localizeJsxAttribute(path, state) {
    const name = t.isJSXIdentifier(path.node.name) ? path.node.name.name : "";
    if (!TRANSLATABLE_ATTRIBUTES.has(name) || !path.node.value) {
      return;
    }

    if (t.isStringLiteral(path.node.value)) {
      path.node.value = t.jsxExpressionContainer(localize(path, state, t.stringLiteral(path.node.value.value)));
      path.skip();
      return;
    }

    if (t.isJSXExpressionContainer(path.node.value) && !t.isJSXEmptyExpression(path.node.value.expression)) {
      path.node.value.expression = localize(path, state, path.node.value.expression);
      path.skip();
    }
  }

  return {
    name: "starlit-render-i18n",
    visitor: {
      // @vitejs/plugin-react also owns JSX visitors. Its transform can replace
      // a parent JSXElement before Babel reaches every JSXText child, leaving
      // literal labels untranslated. Traverse those text nodes eagerly while
      // the original JSX tree is still intact. The regular visitor below is
      // kept for JSX introduced by another transform later in the pipeline.
      Program: {
        enter(path, state) {
          path.traverse({
            JSXText(textPath) {
              localizeJsxText(textPath, state);
            },
            JSXExpressionContainer(expressionPath) {
              localizeJsxExpression(expressionPath, state);
            },
            JSXAttribute(attributePath) {
              localizeJsxAttribute(attributePath, state);
            }
          });
        }
      },
      JSXText(path, state) {
        localizeJsxText(path, state);
      },
      JSXExpressionContainer(path, state) {
        localizeJsxExpression(path, state);
      },
      JSXAttribute(path, state) {
        localizeJsxAttribute(path, state);
      }
    }
  };
};
