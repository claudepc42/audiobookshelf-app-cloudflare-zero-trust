import Box from './Box.vue'

const boxes = {}
export default (part) => (boxes[part] = boxes[part] || { name: 'PlainBox', extends: Box, part })
