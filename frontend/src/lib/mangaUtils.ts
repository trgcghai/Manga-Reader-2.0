const addTag = (
  field: {
    state: { value: string[] }
    handleChange: (v: string[]) => void
  },
  input: string,
  setInput: (v: string) => void,
) => {
  const values = [...field.state.value]
  for (const part of input.split(',')) {
    const trimmed = part.trim()
    if (trimmed && !values.includes(trimmed)) {
      values.push(trimmed)
    }
  }
  if (values.length !== field.state.value.length) {
    field.handleChange(values)
  }
  setInput('')
}

const getStatusVariant = (status: string | undefined) => {
  switch (status) {
    case 'completed':
      return 'default'
    case 'ongoing':
      return 'secondary'
    case 'paused':
      return 'destructive'
    default:
      return 'outline'
  }
}

const getReadingFlagLabel = (flag: string): string =>
  flag
    .split('-')
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join('-')

export { addTag, getStatusVariant, getReadingFlagLabel }
