import { Injectable, OnApplicationShutdown } from '@nestjs/common';

@Injectable()
export class AppService implements OnApplicationShutdown {
    onApplicationShutdown(signal?: string) {
        console.log(signal)
    }
}
