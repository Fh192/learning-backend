export class LockAlreadyAcquiredError extends Error {
    constructor() {
        super()
        this.name = 'LockAlreadyAcquiredError'
    }
}