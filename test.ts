import { ClientProxyFactory, Transport } from '@nestjs/microservices';
import { lastValueFrom } from 'rxjs';

async function test() {
  const client = ClientProxyFactory.create({
    transport: Transport.TCP,
    options: { host: '127.0.0.1', port: 4005 },
  });

  console.log('--- TCP Sanity Check ---');

  try {
    console.log('[1] Testing create-member...');
    const syncPayload = {
      auth0Id: 'auth0|test-user-123',
      username: 'test_user_inkmesh'
    };
    const syncResult = await lastValueFrom(client.send({ cmd: 'create-member' }, syncPayload)).catch(e => `FAILED: ${e.message}`);
    console.log('Payload:', JSON.stringify(syncPayload));
    console.log('Result:', syncResult);

    console.log('\n[2] Testing check-project-role...');
    const rolePayload = {
      auth0_id: 'auth0|test-user-123',
      project_id: '600257fc-5c14-4753-b610-e2a41c1fb0fd',
    };
    const roleResult = await lastValueFrom(client.send({ cmd: 'check-project-role' }, rolePayload)).catch(e => `FAILED: ${e.message}`);
    console.log('Payload:', JSON.stringify(rolePayload));
    console.log('Result:', roleResult);

  } catch (error) {
    console.error('Critical Error:', error.message);
  } finally {
    await client.close();
    console.log('\n--- Test Finished ---');
  }
}

test();

// bb30f2fc-dd09-4df0-96a6-8d5296f36787 services
// 0e1c516d-f7a8-454a-9a11-4bb417c55bf1 api
