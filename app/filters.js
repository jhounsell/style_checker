//
// For guidance on how to create filters see:
// https://prototype-kit.service.gov.uk/docs/filters
//

const govukPrototypeKit = require('govuk-prototype-kit')
const addFilter = govukPrototypeKit.views.addFilter

const MarkdownIt = require('markdown-it');
const md = new MarkdownIt({
  html: false,
  linkify: true,

});
addFilter('govukGuidanceMarkdown', function(text){
    return md.render(text || '');
});

// Add your filters here

