// @ts-nocheck
import type {
    ArgMap,
    CompressedType,
    LinkedArgMap,
    LinkedFieldMap,
    LinkedType,
    LinkedTypeMap,
    SerializedTypeMap,
} from './types'

// A workspace schema has thousands of types and a client uses a few of them,
// so each type is parsed and linked the first time it is reached.
export const linkTypeMap = ({
    scalars,
    types,
}: SerializedTypeMap): LinkedTypeMap => {
    const typeNames = Object.keys(types)
    const scalarIndexes = new Set(scalars)
    const linkedTypes = new Map<string, LinkedType>()

    const linkArgs = (args: ArgMap = {}): LinkedArgMap =>
        Object.fromEntries(
            Object.entries(args).map(([name, arg]) => [
                name,
                // the type string is only stored when it differs from the type name
                arg && (arg[1] || typeNames[arg[0]]),
            ]),
        )

    const linkFields = (type: CompressedType): LinkedFieldMap =>
        Object.fromEntries(
            Object.entries(type).map(([name, field]) => {
                const [typeIndex, args] = field!

                return [
                    name,
                    {
                        get type() {
                            return linkType(typeNames[typeIndex]!)!
                        },
                        get args() {
                            return linkArgs(args)
                        },
                    },
                ]
            }),
        )

    const linkType = (name: string): LinkedType | undefined => {
        const serializedType = types[name]
        const linkedType = linkedTypes.get(name)

        if (linkedType || !serializedType) {
            return linkedType
        }

        const type: CompressedType = JSON.parse(serializedType)
        const newLinkedType = {
            name,
            scalar: Object.keys(type).filter((field) =>
                scalarIndexes.has(type[field]![0]),
            ),
            fields: linkFields(type),
        }

        linkedTypes.set(name, newLinkedType)

        return newLinkedType
    }

    return {
        Query: linkType('Query'),
        Mutation: linkType('Mutation'),
        Subscription: linkType('Subscription'),
    }
}
